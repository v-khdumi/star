# Quick Integration Script for Team Management
# This script automates the integration process

Write-Host "🚀 Team Management Integration Script" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"
$baseDir = "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

# Check if we're in the right directory
if (-not (Test-Path "$baseDir\package.json")) {
    Write-Host "❌ Error: Not in the correct directory!" -ForegroundColor Red
    Write-Host "Expected: $baseDir" -ForegroundColor Yellow
    exit 1
}

# Step 1: Backup old ProductionTeamTab
Write-Host "📦 Step 1: Backing up old ProductionTeamTab.js..." -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$oldFile = "$baseDir\src\components\productions\ProductionTeamTab.js"
$backupFile = "$baseDir\src\components\productions\ProductionTeamTab_BACKUP_$timestamp.js"

if (Test-Path $oldFile) {
    Copy-Item $oldFile $backupFile -Force
    Write-Host "✅ Backup created: ProductionTeamTab_BACKUP_$timestamp.js" -ForegroundColor Green
} else {
    Write-Host "⚠️  Old file not found, skipping backup" -ForegroundColor Yellow
}

# Step 2: Replace with new ProductionTeamTab
Write-Host ""
Write-Host "🔄 Step 2: Installing new ProductionTeamTab.js..." -ForegroundColor Yellow
$newFile = "$baseDir\src\components\productions\ProductionTeamTab_NEW.js"

if (Test-Path $newFile) {
    Copy-Item $newFile $oldFile -Force
    Write-Host "✅ New ProductionTeamTab.js installed" -ForegroundColor Green
    
    # Clean up _NEW file
    Remove-Item $newFile -Force
    Write-Host "✅ Cleaned up temporary file" -ForegroundColor Green
} else {
    Write-Host "❌ Error: ProductionTeamTab_NEW.js not found!" -ForegroundColor Red
    Write-Host "Please ensure all files were created correctly." -ForegroundColor Yellow
    exit 1
}

# Step 3: Verify all required files exist
Write-Host ""
Write-Host "🔍 Step 3: Verifying all required files..." -ForegroundColor Yellow

$requiredFiles = @(
    "src\components\productions\ProductionTeamTab.js",
    "src\components\productions\TeamCreditRow.js",
    "src\components\productions\TeamRoleRow.js",
    "src\components\common\QuickAddPerson.js",
    "src\components\common\QuickAddInstitution.js",
    "server\routes\team.js"
)

$allFilesExist = $true
foreach ($file in $requiredFiles) {
    $fullPath = Join-Path $baseDir $file
    if (Test-Path $fullPath) {
        Write-Host "  ✅ $file" -ForegroundColor Green
    } else {
        Write-Host "  ❌ $file - MISSING!" -ForegroundColor Red
        $allFilesExist = $false
    }
}

if (-not $allFilesExist) {
    Write-Host ""
    Write-Host "❌ Some required files are missing!" -ForegroundColor Red
    Write-Host "Please ensure all components were created correctly." -ForegroundColor Yellow
    exit 1
}

# Step 4: Check if ProductionForm.js was updated
Write-Host ""
Write-Host "🔍 Step 4: Checking ProductionForm.js updates..." -ForegroundColor Yellow
$productionForm = Get-Content "$baseDir\src\components\productions\ProductionForm.js" -Raw

if ($productionForm -match "productionId=\{production\?\.id") {
    Write-Host "✅ ProductionForm.js has been updated with productionId prop" -ForegroundColor Green
} else {
    Write-Host "⚠️  ProductionForm.js may need manual update" -ForegroundColor Yellow
    Write-Host "Please check that ProductionTeamTab receives productionId prop" -ForegroundColor Gray
}

# Step 5: Database migration reminder
Write-Host ""
Write-Host "📋 Step 5: Database Migration" -ForegroundColor Yellow
Write-Host "The database migration needs to be run manually." -ForegroundColor Gray
Write-Host ""
Write-Host "To run the migration:" -ForegroundColor Cyan
Write-Host "  cd scripts" -ForegroundColor White
Write-Host "  psql -U REDACTED -d REDACTED -f create-team-tables.sql" -ForegroundColor White
Write-Host ""
Write-Host "Password: REDACTED" -ForegroundColor Gray

# Step 6: Summary
Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "✅ Integration Complete!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📝 Next Steps:" -ForegroundColor Cyan
Write-Host "  1. Run database migration (see above)" -ForegroundColor White
Write-Host "  2. Restart backend server: cd server ; node index.js" -ForegroundColor White
Write-Host "  3. Restart frontend: npm start" -ForegroundColor White
Write-Host "  4. Test the new team management interface" -ForegroundColor White
Write-Host ""
Write-Host "📚 Documentation:" -ForegroundColor Cyan
Write-Host "  - INTEGRATION-GUIDE-TEAM.md - Full integration guide" -ForegroundColor White
Write-Host "  - TEAM-IMPLEMENTATION-COMPLETE.md - Technical documentation" -ForegroundColor White
Write-Host ""
Write-Host "🧪 Testing:" -ForegroundColor Cyan
Write-Host "  - Run: .\scripts\test-team-api.ps1 (after backend restart)" -ForegroundColor White
Write-Host ""
Write-Host "💾 Backup:" -ForegroundColor Cyan
Write-Host "  - Old file saved as: ProductionTeamTab_BACKUP_$timestamp.js" -ForegroundColor White
Write-Host ""
Write-Host "🎉 Ready to test!" -ForegroundColor Green
