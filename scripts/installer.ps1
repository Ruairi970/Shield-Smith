# Run in the checkout on Windows after npm run windows.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+(-preview\.\d+)?$') { throw 'Invalid release version' }
$fileVersion = $version.Replace('-preview.', '.')
$compiler = Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe'
if (!(Test-Path $compiler)) { $compiler = (Get-Command ISCC.exe).Source }
if (Test-Path release/installer) { throw 'Use a clean release/installer directory' }
Expand-Archive -Path release/ShieldSmith-Windows-x64.zip -DestinationPath release/installer
& $compiler /Qp "/DReleaseVersion=$version" "/DFileVersion=$fileVersion" scripts/installer.iss
if ($LASTEXITCODE -ne 0) { throw 'Failed to build the installer' }
