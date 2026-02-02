# PowerShell Script: Run bibliography_entries migration
# This script runs the Node.js migration to add the bibliography_entries column

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  Bibliography Entries Column Migration" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is available
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Host "ERROR: Node.js is not installed or not in PATH" -ForegroundColor Red
    exit 1
}
Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green
Write-Host ""

# Check if .env file exists
Write-Host "Checking .env configuration..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Write-Host "ERROR: .env file not found" -ForegroundColor Red
    Write-Host "Please create a .env file with database configuration" -ForegroundColor Yellow
    exit 1
}
Write-Host ".env file found" -ForegroundColor Green
Write-Host ""

# Check if migration script exists
$scriptPath = "scripts\migrate-add-bibliography-entries.js"
if (-not (Test-Path $scriptPath)) {
    Write-Host "ERROR: Migration script not found at $scriptPath" -ForegroundColor Red
    exit 1
}

# Confirm before running
Write-Host "This will add the bibliography_entries JSONB column to __production table" -ForegroundColor Yellow
Write-Host ""
$confirm = Read-Host "Continue with migration? (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "Migration cancelled" -ForegroundColor Yellow
    exit 0
}
Write-Host ""

# Run the migration
Write-Host "Running migration..." -ForegroundColor Cyan
Write-Host ""

try {
    node $scriptPath
    $exitCode = $LASTEXITCODE
    
    Write-Host ""
    if ($exitCode -eq 0) {
        Write-Host "================================================" -ForegroundColor Green
        Write-Host "  Migration completed successfully!" -ForegroundColor Green
        Write-Host "================================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Cyan
        Write-Host "1. Restart your backend server" -ForegroundColor White
        Write-Host "2. Test the Bibliography tab in production forms" -ForegroundColor White
        Write-Host "3. Add bibliography entries to a production" -ForegroundColor White
        Write-Host ""
    } else {
        Write-Host "================================================" -ForegroundColor Red
        Write-Host "  Migration failed with exit code: $exitCode" -ForegroundColor Red
        Write-Host "================================================" -ForegroundColor Red
        exit $exitCode
    }
} catch {
    Write-Host "ERROR: Failed to run migration script" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
