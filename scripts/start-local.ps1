$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
$nodeExecutable = if ($nodeCommand) { $nodeCommand.Source } else { $null }
if (-not $nodeExecutable) {
    $runtimePackages = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object Version -Descending
    foreach ($runtimePackage in $runtimePackages) {
        $candidate = Join-Path $runtimePackage.InstallLocation 'dependencies\node\bin\node.exe'
        if (Test-Path -LiteralPath $candidate) { $nodeExecutable = $candidate; break }
    }
}
if (-not $nodeExecutable) { throw 'Node.js not found. Install Node.js 22 LTS or newer, then run START_COMNGON.cmd again.' }
if (-not (Test-Path -LiteralPath '.env')) { throw 'Missing .env. See START_HERE.md for first-time setup.' }
if (-not (Test-Path -LiteralPath 'node_modules\tsx')) { throw 'Missing dependencies. See README.md: npm ci.' }
Write-Host 'Starting ComNgon. Keep this window open. Press Ctrl+C to stop services started here.'
Write-Host 'User: http://localhost:3000 | Admin: http://localhost:3001'
& $nodeExecutable scripts/dev.mjs
exit $LASTEXITCODE
