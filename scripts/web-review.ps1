param(
  [ValidateRange(1024,65535)][int]$Port=8083,
  [switch]$ClearCache
)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$expo=Join-Path $projectRoot 'node_modules/.bin/expo.cmd'
if(!(Test-Path -LiteralPath $expo)){throw 'Install the project dependencies with npm ci before starting the preview.'}
$previousCi=$env:CI
Push-Location -LiteralPath $projectRoot
try {
  # Long-lived review sessions must not reuse an invalidated SSR module graph.
  # This matches our passing browser-test mode; restart for source changes.
  $env:CI='1'
  $cliArguments=@('start','--web','--host','localhost','--port',"$Port",'--max-workers','1')
  if($ClearCache){$cliArguments+='--clear'}
  & $expo @cliArguments
  exit $LASTEXITCODE
} finally {
  $env:CI=$previousCi
  Pop-Location
}
