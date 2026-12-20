# Exercise a private test installation on a fresh Windows CI runner.
$ErrorActionPreference = 'Stop'
$target = Join-Path $env:RUNNER_TEMP ('ShieldSmith Test ' + [guid]::NewGuid())
$setup = Start-Process -PassThru -Wait 'release\ShieldSmith-Setup-x64.exe' -ArgumentList "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /DIR=`"$target`""
if ($setup.ExitCode -ne 0) { throw "Setup exited with $($setup.ExitCode)" }
try {
    $env:ELECTRON_BIN = Join-Path $target 'ShieldSmith.exe'
    $env:TEST_INSTALLED = '1'
    foreach ($file in 'ShieldSmith.exe', 'resources\app\dist\index.html', 'examples\House Bellwater.shieldsmith') {
        $expected = Get-FileHash (Join-Path 'release\installer\ShieldSmith' $file)
        $installed = Get-FileHash (Join-Path $target $file)
        if ($expected.Hash -ne $installed.Hash) { throw "Incorrect installed file $file" }
    }
    node tests/desktop.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Installed editor checks failed' }
} finally {
    $uninstall = Start-Process -PassThru -Wait (Join-Path $target 'unins000.exe') -ArgumentList '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART'
    if ($uninstall.ExitCode -ne 0 -or (Test-Path $env:ELECTRON_BIN)) { throw 'Uninstall failed' }
    Write-Output 'Uninstalled the Windows test build'
}
