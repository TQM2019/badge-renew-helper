$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    New-Item -ItemType Directory -Force build | Out-Null
    function Get-VerifiedDependency($uri, $file, $expected) {
        if (-not (Test-Path -LiteralPath $file)) {
            Invoke-WebRequest -UseBasicParsing -Uri $uri -OutFile $file
        }
        if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $expected) {
            throw "SHA256 mismatch for $file. Review the upstream file before updating."
        }
    }
    Get-VerifiedDependency 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2365.46/microsoft.web.webview2.1.0.2365.46.nupkg' 'build/sdk.zip' '1B0146D842344B8462520FB38AD8EFF46E52031C19B955376C227BEC619FAEFD'
    Get-VerifiedDependency 'https://a.msstatic.com/huya/h5player/signal/libwup.min.js' 'build/libwup.min.js' '82F17F4D6436B1B0B19FC1E603353FAB388C7C1926801F2F504BB327B83A843D'
    Expand-Archive -LiteralPath build/sdk.zip -DestinationPath build/sdk -Force
    $wup = (Get-Content build/libwup.min.js -Encoding UTF8 -Raw) -replace '(?m)^//# sourceMappingURL=.*$', ''
    $engine = (Get-Content engine.js -Encoding UTF8 -Raw).Replace('/* INSERT_WUP */', $wup)
    Set-Content build/engine.js -Value $engine -Encoding UTF8
    & ./icon.ps1
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    $options = @(
        '/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001',
        '/win32icon:build/badge.ico', '/out:build/BadgeRenewHelper.exe',
        '/r:System.Web.Extensions.dll',
        '/r:build/sdk/lib/net45/Microsoft.Web.WebView2.Core.dll',
        '/r:build/sdk/lib/net45/Microsoft.Web.WebView2.WinForms.dll',
        '/res:build/sdk/lib/net45/Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core',
        '/res:build/sdk/lib/net45/Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms',
        '/res:build/sdk/runtimes/win-x64/native/WebView2Loader.dll,loader',
        '/res:build/engine.js,engine', '/res:ui.html,ui', '/res:build/sdk/LICENSE.txt,license'
    )
    & $compiler @options Desk.cs
    if ($LASTEXITCODE) { throw 'Compilation failed' }
    Write-Output 'Built build/BadgeRenewHelper.exe'
} finally {
    Pop-Location
}
