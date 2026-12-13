param(
  [switch]$Clean,
  [switch]$Prebuild,
  [switch]$Universal
)

$ErrorActionPreference = 'Stop'

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$defaultJdkRoot = Join-Path $env:USERPROFILE '.codex\local-tools\jdk-17'
$defaultSdkRoot = Join-Path $env:LOCALAPPDATA 'Android\Sdk'

$jdkRoot = if ($env:JAVA_HOME) { $env:JAVA_HOME } else { $defaultJdkRoot }
$sdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { $defaultSdkRoot }

$javaExe = Join-Path $jdkRoot 'bin\java.exe'

if (-not (Test-Path $javaExe)) {
  throw "JDK 17 was not found at '$jdkRoot'. Install it there or set JAVA_HOME."
}

if (-not (Test-Path $sdkRoot)) {
  throw "Android SDK was not found at '$sdkRoot'. Install it there or set ANDROID_HOME."
}

$env:JAVA_HOME = $jdkRoot
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
if (-not $env:NODE_ENV) {
  $env:NODE_ENV = 'production'
}

$pathEntries = @(
  (Join-Path $jdkRoot 'bin'),
  (Join-Path $sdkRoot 'cmdline-tools\latest\bin'),
  (Join-Path $sdkRoot 'platform-tools')
)
$env:Path = (($pathEntries + ($env:Path -split ';')) | Where-Object { $_ } | Select-Object -Unique) -join ';'

Set-Location $projectRoot

$appJsonPath = Join-Path $projectRoot 'app.json'
if (-not (Test-Path $appJsonPath)) {
  throw "Missing Expo app config: $appJsonPath"
}

$appConfig = Get-Content -Raw $appJsonPath | ConvertFrom-Json
$expoConfig = $appConfig.expo
$appVersionName = [string]$expoConfig.version
$appVersionCode = [int]$expoConfig.android.versionCode
$studioBackgroundColor = [string]$expoConfig.backgroundColor

if (-not $appVersionName -or $appVersionCode -le 0) {
  throw "Invalid app version in '$appJsonPath'."
}
if ($studioBackgroundColor -notmatch '^#[0-9A-Fa-f]{6}$') {
  throw "Invalid Expo backgroundColor in '$appJsonPath'."
}

$signingDir = Join-Path $env:USERPROFILE '.codex\local-tools\gymapp-android-signing'
$easKeystorePath = Join-Path $signingDir 'eas-release.jks'
$easSigningPropertiesPath = Join-Path $signingDir 'eas-signing.properties'

if (-not (Test-Path $easKeystorePath) -or -not (Test-Path $easSigningPropertiesPath)) {
  throw "EAS Android signing material is missing from '$signingDir'. Export the existing production credential first; this build will not generate or use a conflicting fallback key."
}

$signingProperties = @{}
Get-Content $easSigningPropertiesPath | ForEach-Object {
  if ($_ -match '^([^=]+)=(.*)$') {
    $signingProperties[$matches[1]] = $matches[2]
  }
}

$storePassword = $signingProperties['storePassword']
$keyPassword = $signingProperties['keyPassword']
$keyAlias = $signingProperties['keyAlias']
$expectedCertificateSha256 = $signingProperties['sha256']

if (-not $storePassword -or -not $keyPassword -or -not $keyAlias -or -not $expectedCertificateSha256) {
  throw "EAS signing properties are incomplete in '$easSigningPropertiesPath'."
}

$env:GYMAPP_LOCAL_KEYSTORE = $easKeystorePath
$env:GYMAPP_LOCAL_STORE_PASSWORD = $storePassword
$env:GYMAPP_LOCAL_KEY_ALIAS = $keyAlias
$env:GYMAPP_LOCAL_KEY_PASSWORD = $keyPassword
Write-Host "Using the configured EAS Android production signing credential."

if ($Prebuild -or -not (Test-Path (Join-Path $projectRoot 'android\gradlew.bat'))) {
  Write-Host 'Generating Android native project with Expo prebuild...'
  npx expo prebuild --platform android --no-install
  if ($LASTEXITCODE -ne 0) {
    throw "Expo prebuild failed with exit code $LASTEXITCODE."
  }
}

$gradlePropertiesPath = Join-Path $projectRoot 'android\gradle.properties'
if (-not (Test-Path $gradlePropertiesPath)) {
  throw "Missing Gradle properties file: $gradlePropertiesPath"
}

$script:gradleProperties = Get-Content -Raw $gradlePropertiesPath

function Set-GradleProperty {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][string]$Value
  )

  $pattern = "(?m)^$([regex]::Escape($Name))=.*$"
  $line = "$Name=$Value"

  if ($script:gradleProperties -match $pattern) {
    $script:gradleProperties = [regex]::Replace($script:gradleProperties, $pattern, $line)
    return
  }

  if ($script:gradleProperties.Trim().Length -gt 0 -and -not $script:gradleProperties.EndsWith("`n")) {
    $script:gradleProperties += [Environment]::NewLine
  }
  $script:gradleProperties += $line + [Environment]::NewLine
}

Set-GradleProperty 'org.gradle.jvmargs' '-Xmx4096m -XX:MaxMetaspaceSize=1536m -Dfile.encoding=UTF-8'
Set-GradleProperty 'kotlin.daemon.jvmargs' '-Xmx2048m -XX:MaxMetaspaceSize=1536m -Dfile.encoding=UTF-8'
Set-GradleProperty 'org.gradle.parallel' 'false'
$architectures = if ($Universal) { 'armeabi-v7a,arm64-v8a,x86,x86_64' } else { 'arm64-v8a' }
Set-GradleProperty 'reactNativeArchitectures' $architectures

# R8 and resource shrinking intentionally remain at the Expo defaults here.
# Enabling them only in this local generated project would diverge from EAS CNG builds.
# Add expo-build-properties to tracked app config before enabling both build paths together.

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($gradlePropertiesPath, $script:gradleProperties, $utf8NoBom)

$appBuildGradlePath = Join-Path $projectRoot 'android\app\build.gradle'
if (-not (Test-Path $appBuildGradlePath)) {
  throw "Missing app Gradle file: $appBuildGradlePath"
}

$script:appBuildGradle = Get-Content -Raw $appBuildGradlePath
$script:appBuildGradle = [regex]::Replace($script:appBuildGradle, '(?m)^\s*versionCode\s+\d+\s*$', "        versionCode $appVersionCode")
$script:appBuildGradle = [regex]::Replace($script:appBuildGradle, '(?m)^\s*versionName\s+"[^"]+"\s*$', "        versionName `"$appVersionName`"")
if ($script:appBuildGradle -notmatch 'GYMAPP_LOCAL_KEYSTORE') {
  $debugSigningBlock = @"
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
"@
  $releaseSigningBlock = @"
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
        release {
            storeFile file(System.getenv("GYMAPP_LOCAL_KEYSTORE"))
            storePassword System.getenv("GYMAPP_LOCAL_STORE_PASSWORD")
            keyAlias System.getenv("GYMAPP_LOCAL_KEY_ALIAS")
            keyPassword System.getenv("GYMAPP_LOCAL_KEY_PASSWORD")
        }
"@
  $script:appBuildGradle = $script:appBuildGradle.Replace($debugSigningBlock, $releaseSigningBlock)
}

$script:appBuildGradle = $script:appBuildGradle.Replace(
  "            // Caution! In production, you need to generate your own keystore file.`r`n            // see https://reactnative.dev/docs/signed-apk-android.`r`n            signingConfig signingConfigs.debug",
  "            // Local release builds use the configured EAS production signing key.`r`n            signingConfig signingConfigs.release"
)
$script:appBuildGradle = $script:appBuildGradle.Replace(
  "            // Caution! In production, you need to generate your own keystore file.`n            // see https://reactnative.dev/docs/signed-apk-android.`n            signingConfig signingConfigs.debug",
  "            // Local release builds use the configured EAS production signing key.`n            signingConfig signingConfigs.release"
)

if (
  $script:appBuildGradle -notmatch 'GYMAPP_LOCAL_KEYSTORE' -or
  $script:appBuildGradle -notmatch 'signingConfig\s+signingConfigs\.release' -or
  $script:appBuildGradle -notmatch "versionCode\s+$appVersionCode" -or
  $script:appBuildGradle -notmatch "versionName\s+`"$([regex]::Escape($appVersionName))`""
) {
  throw 'Could not apply the required release signing/version configuration to android/app/build.gradle. Refusing to build.'
}

[System.IO.File]::WriteAllText($appBuildGradlePath, $script:appBuildGradle, $utf8NoBom)

$stringsXmlPath = Join-Path $projectRoot 'android\app\src\main\res\values\strings.xml'
if (Test-Path $stringsXmlPath) {
  $stringsXml = Get-Content -Raw $stringsXmlPath
  $stringsXml = [regex]::Replace(
    $stringsXml,
    '<string name="expo_runtime_version">[^<]+</string>',
    "<string name=`"expo_runtime_version`">$appVersionName</string>"
  )
  [System.IO.File]::WriteAllText($stringsXmlPath, $stringsXml, $utf8NoBom)
}

$stylesXmlPath = Join-Path $projectRoot 'android\app\src\main\res\values\styles.xml'
if (Test-Path $stylesXmlPath) {
  $stylesXml = Get-Content -Raw $stylesXmlPath
  $stylesXml = $stylesXml.Replace('parent="Theme.AppCompat.DayNight.NoActionBar"', 'parent="Theme.AppCompat.Light.NoActionBar"')
  $stylesXml = [regex]::Replace(
    $stylesXml,
    '(<item name="android:statusBarColor">)[^<]*(</item>)',
    "`$1$studioBackgroundColor`$2"
  )
  $stylesXml = [regex]::Replace(
    $stylesXml,
    '(<item name="android:navigationBarColor">)[^<]*(</item>)',
    "`$1$studioBackgroundColor`$2"
  )
  $lightThemeItems = @(
    '    <item name="android:forceDarkAllowed" tools:targetApi="29">false</item>',
    "    <item name=`"android:navigationBarColor`">$studioBackgroundColor</item>",
    '    <item name="android:windowLightStatusBar" tools:targetApi="23">true</item>',
    '    <item name="android:windowLightNavigationBar" tools:targetApi="27">true</item>'
  )
  foreach ($item in $lightThemeItems) {
    $itemName = [regex]::Match($item, 'name="([^"]+)"').Groups[1].Value
    if ($itemName -and $stylesXml -notmatch [regex]::Escape("name=`"$itemName`"")) {
      $stylesXml = $stylesXml -replace '(<item name="android:statusBarColor">[^<]*</item>)', "`$1`r`n$item"
    }
  }
  [System.IO.File]::WriteAllText($stylesXmlPath, $stylesXml, $utf8NoBom)
}

Push-Location (Join-Path $projectRoot 'android')
try {
  if ($Clean) {
    .\gradlew.bat --no-daemon --console=plain clean
    if ($LASTEXITCODE -ne 0) {
      throw "Gradle clean failed with exit code $LASTEXITCODE."
    }
  }

  .\gradlew.bat --no-daemon --console=plain assembleRelease
  if ($LASTEXITCODE -ne 0) {
    throw "Android release build failed with exit code $LASTEXITCODE."
  }
}
finally {
  Pop-Location
}

$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path $apkPath)) {
  throw "Build finished, but the APK was not found at '$apkPath'."
}

$buildToolsDir = Get-ChildItem (Join-Path $sdkRoot 'build-tools') -Directory -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -match '^\d+(\.\d+)+$' } |
  Sort-Object { [version]$_.Name } -Descending |
  Select-Object -First 1
if (-not $buildToolsDir) {
  throw "No Android SDK build-tools installation was found under '$sdkRoot'."
}

$apkSigner = Join-Path $buildToolsDir.FullName 'apksigner.bat'
$zipAlign = Join-Path $buildToolsDir.FullName 'zipalign.exe'
if (-not (Test-Path $apkSigner) -or -not (Test-Path $zipAlign)) {
  throw "apksigner or zipalign is missing from '$($buildToolsDir.FullName)'."
}

& $zipAlign -c -P 16 4 $apkPath
if ($LASTEXITCODE -ne 0) {
  throw "APK alignment verification failed with exit code $LASTEXITCODE."
}

$signatureOutput = & $apkSigner verify --verbose --print-certs $apkPath 2>&1
if ($LASTEXITCODE -ne 0) {
  throw "APK signature verification failed with exit code $LASTEXITCODE."
}
$certificateLine = $signatureOutput | Where-Object { $_ -match 'certificate SHA-256 digest:' } | Select-Object -First 1
if (-not $certificateLine) {
  throw 'APK signature verification did not report a signer certificate SHA-256 digest.'
}
$actualCertificateSha256 = (($certificateLine -split ':', 2)[1] -replace ':', '').Trim().ToLowerInvariant()
$normalizedExpectedCertificateSha256 = ($expectedCertificateSha256 -replace ':', '').Trim().ToLowerInvariant()
if ($actualCertificateSha256 -ne $normalizedExpectedCertificateSha256) {
  throw 'APK signer certificate does not match the configured EAS production credential.'
}

$outputDir = Join-Path $projectRoot 'output'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
$artifactArchitecture = if ($Universal) { 'universal' } else { 'arm64' }
$outputApkPath = Join-Path $outputDir "gym-app-$appVersionName-$artifactArchitecture-release.apk"
$compatibilityApkPath = Join-Path $outputDir 'gym-app-local-release.apk'
Copy-Item -Force -Path $apkPath -Destination $outputApkPath
Copy-Item -Force -Path $apkPath -Destination $compatibilityApkPath

Write-Host ''
Write-Host "APK built: $apkPath"
Write-Host "Copied to: $outputApkPath"
Write-Host "Compatibility copy: $compatibilityApkPath"
Write-Host "Architectures: $architectures"
Write-Host 'Signature and alignment verified against the configured EAS production credential.'
Write-Host "Install with USB debugging: adb install -r `"$outputApkPath`""
