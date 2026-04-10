param(
  [int]$Port = 8090
)

$ErrorActionPreference = "Stop"
$Host.UI.RawUI.WindowTitle = "Gym App Server ($Port)"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

if ($projectRoot -notmatch '^\\\\wsl\.localhost\\(?<distro>[^\\]+)\\(?<linuxPath>.+)$') {
  throw "Konnte den WSL-Projektpfad nicht aus '$projectRoot' ableiten."
}

$distro = $Matches.distro
$linuxPath = "/" + (($Matches.linuxPath -replace '\\', '/').TrimStart('/'))

wsl.exe -d $distro -e bash -lc "cd '$linuxPath' && npx expo start --web --port $Port --clear"
