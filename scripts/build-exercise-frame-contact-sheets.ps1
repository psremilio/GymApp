param(
  [string]$OutputDir = (Join-Path $env:TEMP 'gymapp-image-qa')
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$ProjectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$SourceDir = Join-Path $ProjectRoot 'assets\exercise-frames\generated'
$ManifestPath = Join-Path $ProjectRoot 'assets\exercise-frames\manifest.json'
$Manifest = Get-Content -LiteralPath $ManifestPath -Raw | ConvertFrom-Json
$ActiveFiles = @{}
foreach ($Entry in $Manifest.generatedSets) {
  $ActiveFiles[(Split-Path $Entry.file -Leaf)] = $true
}
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$Groups = @{
  arms = @('arms-')
  legs = @('legs-')
  core_neck = @('core-', 'neck-')
  chest_back_shoulder = @('chest-', 'back-', 'shoulder-')
}

function Test-PrefixMatch {
  param(
    [string]$Name,
    [string[]]$Prefixes
  )

  foreach ($Prefix in $Prefixes) {
    if ($Name.StartsWith($Prefix)) {
      return $true
    }
  }

  return $false
}

foreach ($GroupName in $Groups.Keys) {
  $Prefixes = $Groups[$GroupName]
  $Files = Get-ChildItem -Path $SourceDir -Filter '*.png' |
    Where-Object { $ActiveFiles.ContainsKey($_.Name) -and (Test-PrefixMatch -Name $_.Name -Prefixes $Prefixes) } |
    Sort-Object Name

  $Columns = if ($GroupName -eq 'chest_back_shoulder') { 4 } else { 3 }
  $ThumbWidth = 360
  $ThumbHeight = 170
  $LabelHeight = 28
  $Padding = 16
  $TitleHeight = 44
  $Rows = [Math]::Ceiling($Files.Count / $Columns)
  $Width = $Columns * ($ThumbWidth + $Padding) + $Padding
  $Height = $TitleHeight + $Rows * ($ThumbHeight + $LabelHeight + $Padding) + $Padding

  $Bitmap = New-Object System.Drawing.Bitmap($Width, $Height)
  $Graphics = [System.Drawing.Graphics]::FromImage($Bitmap)
  $Graphics.Clear([System.Drawing.Color]::FromArgb(244, 247, 250))
  $Graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  $TitleFont = New-Object System.Drawing.Font('Arial', 18, [System.Drawing.FontStyle]::Bold)
  $LabelFont = New-Object System.Drawing.Font('Arial', 10, [System.Drawing.FontStyle]::Regular)
  $Graphics.DrawString("$GroupName ($($Files.Count))", $TitleFont, [System.Drawing.Brushes]::Black, $Padding, 12)

  for ($Index = 0; $Index -lt $Files.Count; $Index += 1) {
    $File = $Files[$Index]
    $Row = [Math]::Floor($Index / $Columns)
    $Column = $Index % $Columns
    $X = $Padding + $Column * ($ThumbWidth + $Padding)
    $Y = $TitleHeight + $Row * ($ThumbHeight + $LabelHeight + $Padding)
    $Image = [System.Drawing.Image]::FromFile($File.FullName)

    $Scale = [Math]::Min($ThumbWidth / $Image.Width, $ThumbHeight / $Image.Height)
    $DrawWidth = [int]($Image.Width * $Scale)
    $DrawHeight = [int]($Image.Height * $Scale)
    $DrawX = $X + [int](($ThumbWidth - $DrawWidth) / 2)
    $DrawY = $Y + [int](($ThumbHeight - $DrawHeight) / 2)

    $Graphics.FillRectangle([System.Drawing.Brushes]::White, $X, $Y, $ThumbWidth, $ThumbHeight)
    $Graphics.DrawImage($Image, $DrawX, $DrawY, $DrawWidth, $DrawHeight)
    $Pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(185, 195, 210), 1)
    $Graphics.DrawRectangle($Pen, $X, $Y, $ThumbWidth, $ThumbHeight)
    $Pen.Dispose()

    $Label = $File.BaseName -replace '-strip-v\d+$', ''
    $Graphics.DrawString($Label, $LabelFont, [System.Drawing.Brushes]::Black, $X, $Y + $ThumbHeight + 4)
    $Image.Dispose()
  }

  $Target = Join-Path $OutputDir "$GroupName.png"
  $Bitmap.Save($Target, [System.Drawing.Imaging.ImageFormat]::Png)
  $Graphics.Dispose()
  $Bitmap.Dispose()

  [PSCustomObject]@{
    Group = $GroupName
    Count = $Files.Count
    File = $Target
  }
}
