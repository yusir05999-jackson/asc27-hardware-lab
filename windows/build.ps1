#requires -Version 7.0
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not $IsWindows -or -not [Environment]::Is64BitOperatingSystem) {throw 'Build on Windows x64.'}
    $version = (Get-Content -Raw package.json | ConvertFrom-Json).version
    if ($version -notmatch '^\d+\.\d+\.\d+$') {throw 'Invalid product version'}
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    New-Item -ItemType Directory -Path 'out/tools','out/app/web','release' -Force | Out-Null
    function Expand-LabTool([string]$name,[string]$url,[string]$hash) {
        $file = Join-Path $PWD "out/tools/$name.zip"
        $dir = Join-Path $PWD "out/tools/$name"
        if (-not (Test-Path -LiteralPath $file)) {
            Invoke-WebRequest -Uri $url -TimeoutSec 180 -OutFile $file
        }
        if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $hash) { throw "Invalid SHA-256 for $name" }
        [IO.Compression.ZipFile]::ExtractToDirectory($file,$dir,$true)
    }
    Expand-LabTool 'webview2' 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg' '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA'
    Expand-LabTool 'wix' 'https://github.com/wixtoolset/wix3/releases/download/wix3141rtm/wix314-binaries.zip' '6AC824E1642D6F7277D0ED7EA09411A508F6116BA6FAE0AA5F2C7DAA2FF43D31'
    & ./package.ps1
    Copy-Item -LiteralPath 'dist/ASC27-超算硬件实验室.html' -Destination 'out/app/web/index.html' -Force
    $sdk = 'out/tools/webview2'
    foreach ($name in 'Core','WinForms'){
        Copy-Item -LiteralPath "$sdk/lib/net462/Microsoft.Web.WebView2.$name.dll" -Destination 'out/app' -Force
    }
    Copy-Item -LiteralPath "$sdk/runtimes/win-x64/native/WebView2Loader.dll" -Destination 'out/app' -Force
    foreach ($name in 'LICENSE','NOTICE') {
        Copy-Item -LiteralPath "$sdk/$name.txt" -Destination "out/app/WebView2-$name.txt" -Force
    }
    Copy-Item -LiteralPath 'node_modules/three/LICENSE' -Destination 'out/app/Three-LICENSE.txt' -Force
    & $compiler /nologo /target:exe /r:System.Drawing.dll /out:out\Artwork.exe .\windows\Artwork.cs
    if ($LASTEXITCODE) {throw 'Icon compilation failed'}
    & ./out/Artwork.exe
    if ($LASTEXITCODE) {throw 'Icon generation failed'}
    Set-Content -Path 'out/Version.cs' -Value ('[assembly:System.Reflection.AssemblyVersion("{0}.0")]' -f $version) -Encoding ascii
    & $compiler /nologo /target:exe /r:System.Net.Http.dll /r:System.Runtime.Serialization.dll /out:out\TestFeed.exe windows\UpdateFeed.cs windows\TestFeed.cs
    if ($LASTEXITCODE) {throw 'Update test compilation failed'}
    & ./out/TestFeed.exe
    if ($LASTEXITCODE) {throw 'Update tests failed'}
    $cscFlags = @('/nologo','/platform:x64','/target:winexe','/optimize+','/codepage:65001','/win32icon:out\Lab.ico',
      '/win32manifest:windows\Lab.manifest','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Core.dll',
      '/r:out\app\Microsoft.Web.WebView2.Core.dll','/r:out\app\Microsoft.Web.WebView2.WinForms.dll',
      '/r:System.Net.Http.dll','/r:System.Runtime.Serialization.dll','/r:System.Web.Extensions.dll',
      '/out:out\app\ASC27Lab.exe','.\out\Version.cs','.\windows\Lab.cs','.\windows\UpdateFeed.cs','.\windows\Updates.cs')
    & $compiler @cscFlags
    if ($LASTEXITCODE) {throw 'Windows compilation failed'}
    $msi = "ASC27-Hardware-Lab-$version-x64.msi"
    $portable = "ASC27-Hardware-Lab-$version-offline.zip"
    & ./out/tools/wix/candle.exe -nologo -arch x64 "-dLabVersion=$version" -out out/Setup.wixobj windows/Setup.wxs
    if ($LASTEXITCODE) {throw 'WiX compilation failed'}
    & ./out/tools/wix/light.exe -nologo -ext WixUIExtension -cultures:zh-CN -spdb -out "release/$msi" out/Setup.wixobj
    if ($LASTEXITCODE) {throw 'MSI linking failed'}
    Copy-Item -LiteralPath 'ASC27-队内训练包.zip' -Destination "release/$portable" -Force
    $lines = foreach ($item in $msi,$portable) {
        $digest = (Get-FileHash -LiteralPath "release/$item" -Algorithm SHA256).Hash.ToLowerInvariant()
        "$digest  $item"
    }
    $lines | Set-Content -LiteralPath release/SHA256SUMS.txt -Encoding ascii
    $lines
} finally {
    Pop-Location
}
