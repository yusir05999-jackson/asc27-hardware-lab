#requires -Version 7.0
# This exercise is for a clean test account. Do not alter an existing installation.
param([switch]$CustomPath)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $version = (Get-Content -Raw package.json | ConvertFrom-Json).version
    $msi = (Resolve-Path -LiteralPath "release/ASC27-Hardware-Lab-$version-x64.msi").Path
    $defaultDir = Join-Path $env:LOCALAPPDATA 'ASC27 Hardware Lab'
    $program = if ($CustomPath) { Join-Path $PWD 'out\check\自定义安装 ASC27' } else { $defaultDir }
    $exe = Join-Path $program 'ASC27Lab.exe'
    $lnks = 'Programs','DesktopDirectory' | ForEach-Object { Join-Path ([Environment]::GetFolderPath($_)) 'ASC27 超算硬件实验室.lnk' }
    $registry = 'HKCU:\Software\ASC27HardwareLab\Components'
    $uninstall = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall'
    $installed = Get-ChildItem -LiteralPath $uninstall -ErrorAction SilentlyContinue | Where-Object { $_.GetValue('DisplayName') -eq 'ASC27 超算硬件实验室' }
    if ($installed) {throw 'Lab already registered. No changes made.'}
    foreach ($p in @($defaultDir,$program,$registry)+$lnks) {
        if (Test-Path -LiteralPath $p) {throw "Previous install detected at $p. No changes made."}
    }
    $logs = New-Item -ItemType Directory -Force -Path 'out/check'
    function Invoke-LabInstaller([string]$action,[string]$log) {
        $report = Join-Path $logs.FullName $log
        $options = @($action, ('"'+$msi+'"'),'/qn','/norestart','/L*v',('"'+$report+'"'))
        if ($CustomPath -and $action -eq '/i') { $options += ('INSTALLDIR="'+$program+'"') }
        $proc = Start-Process -FilePath "$env:SystemRoot\System32\msiexec.exe" -ArgumentList $options -WindowStyle Hidden -Wait -PassThru
        if ($proc.ExitCode -ne 0) {throw "msiexec $action exit code $($proc.ExitCode). See $log."}
    }
    Invoke-LabInstaller '/i' 'install.log'
    try {
        if ($CustomPath) { Invoke-LabInstaller '/fa' 'repair.log' }
        if (!(Test-Path -LiteralPath $exe) -or !(Test-Path -LiteralPath $registry)) { throw 'Missing application or registration' }
        if ((Get-ItemPropertyValue -LiteralPath $registry -Name InstallDir).TrimEnd('\') -ne $program) { throw 'Saved directory mismatch' }
        if ($CustomPath -and (Test-Path -LiteralPath $defaultDir)) { throw 'Unexpected default folder' }
        $shell = New-Object -ComObject WScript.Shell
        foreach ($lnk in $lnks) {
            if (!(Test-Path -LiteralPath $lnk) -or $shell.CreateShortcut($lnk).TargetPath -ne $exe) { throw "Missing shortcut $lnk" }
        }
        foreach ($p in (Get-ChildItem 'out/app' -File -Recurse)) {
            $name = [IO.Path]::GetRelativePath((Resolve-Path 'out/app').Path,$p.FullName)
            if ((Get-FileHash -LiteralPath $p.FullName).Hash -ne (Get-FileHash -LiteralPath (Join-Path $program $name)).Hash) { throw "Payload mismatch for $name" }
        }
        Write-Output 'Installed. Payload, per-user registration, desktop and Start Menu shortcuts OK.'
        $app = Start-Process -FilePath $exe -ArgumentList '--self-test' -WindowStyle Hidden -PassThru
        if (!$app.WaitForExit(45000)) { $app.Kill(); throw 'The desktop self-test timed out.' }
        if ($app.ExitCode -ne 0) {throw "Desktop self-test exit code $($app.ExitCode)"}
        Write-Output 'Installed WebView2 host rendered the learning screen and opened embedded exercise C with WebGL.'
    } finally {
        Invoke-LabInstaller '/x' 'uninstall.log'
        foreach ($p in @($defaultDir,$program,$registry)+$lnks) {
            if (Test-Path -LiteralPath $p) {throw "Unexpected remaining item $p"}
        }
        Write-Output 'Uninstalled. Registration, installed files and both shortcuts were removed.'
    }
} finally {
    Pop-Location
}
