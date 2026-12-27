param(
  [string]$ApkPath='android/app/build/outputs/apk/release/app-release.apk',
  [ValidateSet('arm64-v8a','x86_64')][string]$Architecture='arm64-v8a',
  [switch]$ExpectForegroundLocation
)
$ErrorActionPreference='Stop'
$apk=(Resolve-Path -LiteralPath $ApkPath).Path
$tools=Join-Path $env:LOCALAPPDATA 'Android/Sdk/build-tools/37.0.0'
$env:JAVA_HOME=(Resolve-Path '.tools/jdk-17.0.21.1+2').Path
$env:PATH=(Join-Path $env:JAVA_HOME 'bin')+';'+$env:PATH
$badging=(& (Join-Path $tools 'aapt.exe') dump badging $apk)-join "`n"
if($LASTEXITCODE -ne 0){throw 'APK manifest inspection failed.'}
$signing=(& (Join-Path $tools 'apksigner.bat') verify --verbose --print-certs $apk 2>&1)-join "`n"
if($LASTEXITCODE -ne 0){throw 'APK signature verification failed.'}
& (Join-Path $tools 'zipalign.exe') -c -P 16 4 $apk | Out-Null
if($LASTEXITCODE -ne 0){throw 'APK alignment check failed.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($apk)
try{
$bundle=$zip.GetEntry('assets/index.android.bundle')
if(!$bundle -or $bundle.Length -lt 1000000){throw 'Standalone JS bundle is missing.'}
$stream=$bundle.Open();$memory=[IO.MemoryStream]::new()
try{$stream.CopyTo($memory);$bundleBytes=$memory.ToArray()}finally{$stream.Dispose();$memory.Dispose()}
$bundleText=[Text.Encoding]::UTF8.GetString($bundleBytes)
$secretChecks=0;$secretFound=$false
$privateFile=Join-Path (Get-Location) '.cache/supabase/livekit-secrets.env'
if(Test-Path -LiteralPath $privateFile){foreach($line in [IO.File]::ReadAllLines($privateFile)){$secretMatch=[regex]::Match($line,'^\s*(LIVEKIT_API_KEY|LIVEKIT_API_SECRET)\s*=\s*(.*?)\s*$');if($secretMatch.Success){$value=$secretMatch.Groups[2].Value.Trim().Trim([char[]]@([char]34,[char]39));if($value.Length -gt 7){$secretChecks++;if($bundleText.Contains($value)){$secretFound=$true}}}}}
$fcmFile=Join-Path (Get-Location) '.cache/supabase/fcm-service-account.json'
if(Test-Path -LiteralPath $fcmFile){
  try{$fcm=([IO.File]::ReadAllText($fcmFile)|ConvertFrom-Json)}catch{throw 'Configured FCM server file could not be parsed; private details suppressed.'}
  if($fcm.private_key -isnot [string] -or $fcm.private_key.Length -lt 100){throw 'Configured FCM server key could not be checked.'}
  $secretChecks++
  # Check the PEM, its JSON-escaped form and individual key-body lines. Never
  # emit values; this is a check of known local keys, not an exhaustive audit.
  $candidates=@($fcm.private_key,$fcm.private_key.Replace("`r",'').Replace("`n",'\n'))
  $candidates+=@($fcm.private_key -split '[\r\n]+'|Where-Object {$_ -match '^[A-Za-z0-9+/=]{32,}$'})
  foreach($candidate in $candidates){if($bundleText.Contains($candidate)){$secretFound=$true}}
}
$mapsFile=Join-Path (Get-Location) '.cache/supabase/maps-secrets.env'
if(Test-Path -LiteralPath $mapsFile){foreach($line in [IO.File]::ReadAllLines($mapsFile)){$mapMatch=[regex]::Match($line,'^\s*ORS_API_KEY\s*=\s*(.*?)\s*$');if($mapMatch.Success){$mapKey=$mapMatch.Groups[1].Value.Trim().Trim([char[]]@([char]34,[char]39));if($mapKey.Length -gt 7){$secretChecks++;if($bundleText.Contains($mapKey)){$secretFound=$true}}}}}
if($secretFound){throw 'Private server credential detected in bundled app; artifact must not be distributed.'}
$abis=@($zip.Entries|Where-Object {$_.FullName -match '^lib/([^/]+)/'}|ForEach-Object {$_.FullName.Split('/')[1]}|Sort-Object -Unique)
$minSdk=[regex]::Match($badging,"sdkVersion:'(\d+)'").Groups[1].Value
$result=[ordered]@{signatureVerified=$true;aligned16K=$true;standaloneBundle=$true;bundleBytes=$bundle.Length;debuggable=($badging -match 'application-debuggable');arm64Only=($abis.Count -eq 1 -and $abis[0] -eq 'arm64-v8a');minSdk=[int]$minSdk;packageCorrect=($badging -match "package: name='pk.edu.sathchalo.app'");knownPrivateCredentialsChecked=$secretChecks;knownPrivateCredentialsAbsent=(!$secretFound);cameraPermission=($badging -match 'android.permission.CAMERA');microphonePermission=($badging -match 'android.permission.RECORD_AUDIO');locationPermission=($badging -match 'android.permission.ACCESS_(FINE|COARSE)_LOCATION');storageReadPermission=($badging -match 'android.permission.READ_(EXTERNAL_STORAGE|MEDIA_IMAGES|MEDIA_VIDEO)');testCertificate=($signing -match 'CN=Android Debug');bytes=(Get-Item -LiteralPath $apk).Length;sha256=(Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash}
$result.architecture=$Architecture
$result.requestedArchitectureOnly=($abis.Count -eq 1 -and $abis[0] -eq $Architecture)
$result.backgroundLocationPermission=($badging -match 'android.permission.ACCESS_BACKGROUND_LOCATION')
$result.locationForegroundServicePermission=($badging -match 'android.permission.FOREGROUND_SERVICE_LOCATION')
if($result.debuggable -or !$result.requestedArchitectureOnly -or !$result.packageCorrect -or ($result.locationPermission -ne [bool]$ExpectForegroundLocation) -or $result.backgroundLocationPermission -or $result.locationForegroundServicePermission -or $result.storageReadPermission -or !$result.testCertificate){throw 'APK configuration differs from the requested standalone architecture test build.'}
$inspection=if($Architecture -eq 'arm64-v8a'){'.cache/android/phone-preview-inspection.json'}else{'.cache/android/emulator-preview-inspection.json'}
$result|ConvertTo-Json -Compress|Set-Content $inspection -Encoding utf8
$result|ConvertTo-Json -Compress
}finally{$zip.Dispose()}
