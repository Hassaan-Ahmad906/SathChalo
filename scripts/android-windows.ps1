param(
  [ValidateSet('Check', 'Run', 'Studio', 'Build')][string]$Mode = 'Run',
  [ValidateRange(1024, 65535)][int]$Port = 8084,
  [ValidateSet('x86_64', 'arm64-v8a', 'armeabi-v7a', 'x86')][string]$Architecture = 'x86_64',
  [ValidateSet('Debug', 'Preview')][string]$BuildVariant = 'Debug',
  [string]$Device,
  [switch]$NoBundler
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot

function Find-ToolRoot([string[]]$Candidates, [string]$RelativeTool) {
  foreach ($candidate in $Candidates) {
    if ($candidate -and (Test-Path -LiteralPath (Join-Path $candidate $RelativeTool))) {
      return (Resolve-Path -LiteralPath $candidate).Path
    }
  }
  return $null
}

function Get-NativeCacheDrive {
  $cache = Join-Path $projectRoot '.cache/android/cxx'
  New-Item -ItemType Directory -Path $cache -Force | Out-Null
  $cache = (Resolve-Path -LiteralPath $cache).Path
  foreach ($mapping in (& subst.exe)) {
    if ($mapping -match '^([A-Z]):\\: => (.+)$' -and $Matches[2] -eq $cache) {
      return "$($Matches[1]):/"
    }
  }
  $usedDrives = [IO.DriveInfo]::GetDrives().Name
  foreach ($letter in ('R','Q','T','U','V','W','Y','Z')) {
    if ($usedDrives -contains "$($letter):\") { continue }
    & subst.exe "$($letter):" $cache | Out-Null
    if ($LASTEXITCODE -eq 0) { return "$($letter):/" }
  }
  throw 'No free drive letter is available for the temporary Android C++ output cache.'
}

$sdkRoot = Find-ToolRoot @($env:SATHCHALO_ANDROID_HOME, $env:ANDROID_HOME, (Join-Path $env:LOCALAPPDATA 'Android/Sdk')) 'platform-tools/adb.exe'
$localJdk = Get-ChildItem -LiteralPath (Join-Path $projectRoot '.tools') -Directory -Filter '*17*' -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
$jdkRoot = Find-ToolRoot @($env:SATHCHALO_JAVA_HOME, $localJdk, (Join-Path $env:ProgramFiles 'Android/Android Studio/jbr'), $env:JAVA_HOME) 'bin/javac.exe'
if (-not $sdkRoot) { throw 'Install Android SDK Platform-Tools in Android Studio, or set SATHCHALO_ANDROID_HOME to your SDK directory.' }
if (-not $jdkRoot) { throw 'Install Android Studio with its bundled JDK, or set SATHCHALO_JAVA_HOME to a compatible JDK directory.' }

# These settings apply only to this process and its children; global Java/PATH are unchanged.
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:JAVA_HOME = $jdkRoot
$env:PATH = (Join-Path $jdkRoot 'bin') + ';' + (Join-Path $sdkRoot 'platform-tools') + ';' + (Join-Path $sdkRoot 'emulator') + ';' + $env:PATH
$env:EXPO_NO_TELEMETRY = '1'
$env:EXPO_NO_DEV_MENU = '1'
$env:DEBUG = $null
$env:GRADLE_OPTS = ($env:GRADLE_OPTS + ' -Dorg.gradle.workers.max=2').Trim()

Push-Location -LiteralPath $projectRoot
try {
  if ($Mode -eq 'Check') {
    & (Join-Path $jdkRoot 'bin/java.exe') -version
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & (Join-Path $sdkRoot 'platform-tools/adb.exe') version
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $devices = & (Join-Path $sdkRoot 'platform-tools/adb.exe') devices
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host ('Authorized Android devices/emulators: ' + @($devices | Where-Object { $_ -match '\sdevice$' }).Count)
    $emulator = Join-Path $sdkRoot 'emulator/emulator.exe'
    if (Test-Path -LiteralPath $emulator) { & $emulator -list-avds }
    exit 0
  }

  $nativeRoot = Join-Path $projectRoot 'android'
  $nativeBuild = Join-Path $nativeRoot 'build.gradle'
  $nativeContents = if (Test-Path -LiteralPath $nativeBuild) { [IO.File]::ReadAllText($nativeBuild) } else { '' }
  if ($nativeContents -notmatch '(?s)scripts/windows-native-build\.gradle.*apply plugin: ["'']expo-root-project') {
    & npx.cmd expo prebuild --platform android --no-install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }

  if (Test-Path -LiteralPath (Join-Path $nativeRoot 'settings.gradle')) {
    $nativeCache = Get-NativeCacheDrive
    $localProperties = Join-Path $nativeRoot 'local.properties'
    $properties = if (Test-Path -LiteralPath $localProperties) { [IO.File]::ReadAllLines($localProperties) } else { @() }
    $properties = @($properties | Where-Object { $_ -notmatch '^(sdk\.dir|sathchalo\.cmakeCache)\s*=' })
    $properties += 'sdk.dir=' + $sdkRoot.Replace('\', '/')
    $properties += 'sathchalo.cmakeCache=' + $nativeCache
    [IO.File]::WriteAllLines($localProperties, [string[]]$properties, [Text.UTF8Encoding]::new($false))
    # Android Studio's GRADLE_LOCAL_JAVA_HOME macro reads this ignored project setting.
    $gradleDirectory = Join-Path $nativeRoot '.gradle'
    New-Item -ItemType Directory -Path $gradleDirectory -Force | Out-Null
    $gradleConfig = Join-Path $gradleDirectory 'config.properties'
    $existingConfig = if (Test-Path -LiteralPath $gradleConfig) { [IO.File]::ReadAllLines($gradleConfig) } else { @() }
    $newConfig = @($existingConfig | Where-Object { $_ -notmatch '^java\.home\s*=' }) + ('java.home=' + $jdkRoot.Replace('\', '/'))
    [IO.File]::WriteAllLines($gradleConfig, [string[]]$newConfig, [Text.UTF8Encoding]::new($false))
    $releaseFile = Join-Path $jdkRoot 'release'
    if ((Test-Path -LiteralPath $releaseFile) -and ([IO.File]::ReadAllText($releaseFile) -match '(?m)^JAVA_VERSION="17\.')) {
      # Studio's daemon criteria override JAVA_HOME; keep this generated project on the installed JDK.
      $criteriaPath = Join-Path $nativeRoot 'gradle/gradle-daemon-jvm.properties'
      [IO.File]::WriteAllText($criteriaPath, "# Project-local Java 17; generated native configuration only.`ntoolchainVersion=17`n", [Text.UTF8Encoding]::new($false))
    }
  }

  if ($Mode -eq 'Studio') {
    $studio = Join-Path $env:ProgramFiles 'Android/Android Studio/bin/studio64.exe'
    if (-not (Test-Path -LiteralPath $studio)) { throw 'Open this project\android folder in Android Studio manually; the standard Studio executable was not found.' }
    Start-Process -FilePath $studio -ArgumentList ('"' + $nativeRoot + '"') -WindowStyle Normal
    exit 0
  }

  if ($Mode -eq 'Build') {
    $gradleTask = ':app:assembleDebug'
    $buildOptions = @()
    if ($BuildVariant -eq 'Preview') {
      # A standalone internal-testing APK, using the generated debug certificate.
      # Never silently package this task with an owner's production signing key.
      $appGradle = [IO.File]::ReadAllText((Join-Path $nativeRoot 'app/build.gradle'))
      if ($appGradle -notmatch '(?s)release\s*\{.*?signingConfig\s+signingConfigs\.debug') {
        throw 'Preview requires the generated debug signing configuration; production signing was not used.'
      }
      $gradleTask = ':app:assembleRelease'
      $env:NODE_ENV = 'production'
      $env:CI = '1'
      # Use a fresh JVM for the standalone build. An old daemon can retain a
      # stale network context; dependency reads must not wait indefinitely.
      # Extract compressed native libraries on install. This also avoids the
      # SoLoader direct-APK ABI lookup failure on ARM-translating emulators.
      $buildOptions = @('--no-daemon', '-Pexpo.useLegacyPackaging=true', '-Dorg.gradle.internal.http.connectionTimeout=15000',
        '-Dorg.gradle.internal.http.socketTimeout=30000')
    }
    Push-Location -LiteralPath $nativeRoot
    try {
      & .\gradlew.bat $gradleTask "-PreactNativeArchitectures=$Architecture" "-PreactNativeDevServerPort=$Port" --max-workers=2 --console plain @buildOptions
      exit $LASTEXITCODE
    } finally {
      Pop-Location
    }
  }

  $expoArguments = @('expo', 'run:android', '--port', "$Port")
  if ($Device) { $expoArguments += @('--device', $Device) }
  if ($NoBundler) { $expoArguments += '--no-bundler' }
  & npx.cmd @expoArguments
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
