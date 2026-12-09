$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host 'Node.js 20 or newer is required.' -ForegroundColor Red
    Write-Host 'Install Node.js from https://nodejs.org/ and reopen this script.'
    exit 1
}
node .\server.mjs
