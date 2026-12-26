#requires -Version 7.0
# This exercise is for a clean test account. Do not alter an existing installation.
param([switch]$CustomPath,[switch]$AllUsers)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $version = (Get-Content -Raw package.json | ConvertFrom-Json).version
    $msi = (Resolve-Path -LiteralPath "release/ASC27-Hardware-Lab-$version-x64.msi").Path
    if ($AllUsers) {
        $principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
        if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'AllUsers requires an elevated test account.' }
        if ($CustomPath) {throw 'Use the default protected folder for machine-wide testing.'}
    }
    $base = if ($AllUsers) { $env:ProgramFiles } else { $env:LOCALAPPDATA }
    $defaultDir = Join-Path $base 'ASC27 Hardware Lab'
    $program = if ($CustomPath) { Join-Path $PWD 'out\check\自定义安装 ASC27' } else { $defaultDir }
    $exe = Join-Path $program 'ASC27Lab.exe'
    $folders = if ($AllUsers) {'CommonPrograms','CommonDesktopDirectory'} else {'Programs','DesktopDirectory'}
    $lnks = $folders | ForEach-Object { Join-Path ([Environment]::GetFolderPath($_)) 'ASC27 超算硬件实验室.lnk' }
    $registry = if ($AllUsers) {'HKLM:\Software\ASC27HardwareLab\Components'} else {'HKCU:\Software\ASC27HardwareLab\Components'}
    $installer = New-Object -ComObject WindowsInstaller.Installer
    if (@($installer.RelatedProducts('{2DB13515-9E5D-4697-9EE9-2A0020A11240}')).Count) {throw 'Lab already registered. No changes made.'}
    foreach ($p in @($defaultDir,$program,'HKLM:\Software\ASC27HardwareLab\Components','HKCU:\Software\ASC27HardwareLab\Components')+$lnks) {
        if (Test-Path -LiteralPath $p) {throw "Previous install detected at $p. No changes made."}
    }
    $logs = New-Item -ItemType Directory -Force -Path 'out/check'
    function Invoke-LabInstaller([string]$action,[string]$log) {
        $report = Join-Path $logs.FullName $log
        $options = @($action, ('"'+$msi+'"'),'/qn','/norestart','/L*v',('"'+$report+'"'))
        if ($CustomPath -and $action -eq '/i') { $options += ('INSTALLDIR="'+$program+'"') }
        if ($AllUsers -and $action -eq '/i') { $options += 'ALLUSERS=1' }
        $proc = Start-Process -FilePath "$env:SystemRoot\System32\msiexec.exe" -ArgumentList $options -WindowStyle Hidden -Wait -PassThru
        if ($proc.ExitCode -ne 0) {throw "msiexec $action exit code $($proc.ExitCode). See $log."}
    }
    Invoke-LabInstaller '/i' 'install.log'
    try {
        if ($CustomPath) { Invoke-LabInstaller '/fa' 'repair.log' }
        if (!(Test-Path -LiteralPath $exe) -or !(Test-Path -LiteralPath $registry)) { throw 'Missing application or registration' }
        if ((Get-ItemPropertyValue -LiteralPath $registry -Name InstallDir).TrimEnd('\') -ne $program) { throw 'Saved directory mismatch' }
        if ($CustomPath -and (Test-Path -LiteralPath $defaultDir)) { throw 'Unexpected default folder' }
        foreach ($lnk in $lnks) {
            if (!(Test-Path -LiteralPath $lnk)) {throw "Missing shortcut $lnk"}
            $target = $installer.ShortcutTarget($lnk)
            if ($installer.ComponentPath($target.StringData(1),$target.StringData(3)) -ne $exe) { throw "Wrong target for $lnk" }
        }
        foreach ($p in (Get-ChildItem 'out/app' -File -Recurse)) {
            $name = [IO.Path]::GetRelativePath((Resolve-Path 'out/app').Path,$p.FullName)
            if ((Get-FileHash -LiteralPath $p.FullName).Hash -ne (Get-FileHash -LiteralPath (Join-Path $program $name)).Hash) { throw "Payload mismatch for $name" }
        }
        Write-Output "Installed. Payload, registration, desktop and Start Menu shortcuts OK. AllUsers=$AllUsers"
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
