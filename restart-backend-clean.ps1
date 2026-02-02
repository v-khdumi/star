# Script pentru restart curat al backend-ului

Write-Host "RESTART BACKEND - CLEAN CACHE" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan

# Stop all Node.js processes
Write-Host "`nStopping Node.js processes..." -ForegroundColor Yellow
Stop-Process -Name node -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Check if processes were stopped
$remainingProcesses = Get-Process -Name node -ErrorAction SilentlyContinue
if ($remainingProcesses) {
    Write-Host "WARNING: Node.js processes still running!" -ForegroundColor Red
    Write-Host "Please stop them manually or restart your computer." -ForegroundColor Red
    exit 1
} else {
    Write-Host "All Node.js processes stopped successfully" -ForegroundColor Green
}

# Delete Node.js cache from server folder
$serverPath = "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server"
$nodeModulesCache = Join-Path $serverPath "node_modules\.cache"

if (Test-Path $nodeModulesCache) {
    Write-Host "`nDeleting Node.js cache..." -ForegroundColor Yellow
    Remove-Item -Path $nodeModulesCache -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "Cache deleted successfully" -ForegroundColor Green
}

# Start backend
Write-Host "`nStarting backend server..." -ForegroundColor Green
Write-Host "  Folder: $serverPath" -ForegroundColor Gray
Write-Host "  Script: node index.js" -ForegroundColor Gray
Write-Host "`nLook for this message in console: v14.0-ALPHA-SORT-LETTERS-FIRST" -ForegroundColor Cyan
Write-Host ""

# Navigate to folder and start server
Set-Location $serverPath
node index.js
