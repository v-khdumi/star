# PowerShell Script to Create All Gallery Tables (Images + Videos)
# Run this script to set up both image and video tables in the database

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Complete Gallery Tables Migration" -ForegroundColor Cyan
Write-Host "Images + Videos" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if SQL files exist
$imageSqlFile = Join-Path $PSScriptRoot "create-image-gallery-tables.sql"
$videoSqlFile = Join-Path $PSScriptRoot "create-video-gallery-tables.sql"

$filesOk = $true
if (-not (Test-Path $imageSqlFile)) {
    Write-Host "ERROR: Image SQL file not found: $imageSqlFile" -ForegroundColor Red
    $filesOk = $false
}
if (-not (Test-Path $videoSqlFile)) {
    Write-Host "ERROR: Video SQL file not found: $videoSqlFile" -ForegroundColor Red
    $filesOk = $false
}

if (-not $filesOk) {
    exit 1
}

Write-Host "✓ Image SQL file found: $imageSqlFile" -ForegroundColor Green
Write-Host "✓ Video SQL file found: $videoSqlFile" -ForegroundColor Green
Write-Host ""

# Get database connection details
Write-Host "Enter database connection details:" -ForegroundColor Yellow
Write-Host "(Press Enter to use default values in brackets)" -ForegroundColor Gray
Write-Host ""

$dbHost = Read-Host "Database host [localhost]"
if ([string]::IsNullOrWhiteSpace($dbHost)) { $dbHost = "localhost" }

$dbPort = Read-Host "Database port [5432]"
if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = "5432" }

$dbName = Read-Host "Database name [stardb]"
if ([string]::IsNullOrWhiteSpace($dbName)) { $dbName = "stardb" }

$dbUser = Read-Host "Database user [postgres]"
if ([string]::IsNullOrWhiteSpace($dbUser)) { $dbUser = "postgres" }

$dbPassword = Read-Host "Database password" -AsSecureString
$dbPasswordPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($dbPassword)
)

Write-Host ""
Write-Host "Connection details:" -ForegroundColor Yellow
Write-Host "  Host: $dbHost" -ForegroundColor Gray
Write-Host "  Port: $dbPort" -ForegroundColor Gray
Write-Host "  Database: $dbName" -ForegroundColor Gray
Write-Host "  User: $dbUser" -ForegroundColor Gray
Write-Host ""

# Confirm before proceeding
$confirm = Read-Host "Proceed with complete migration? (yes/no)"
if ($confirm -ne "yes") {
    Write-Host "Migration cancelled." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Starting migrations..." -ForegroundColor Cyan
Write-Host ""

# Set PGPASSWORD environment variable
$env:PGPASSWORD = $dbPasswordPlain

try {
    # Check if psql is available
    $psqlPath = Get-Command psql -ErrorAction SilentlyContinue
    if (-not $psqlPath) {
        Write-Host "ERROR: psql command not found. Please install PostgreSQL client tools." -ForegroundColor Red
        Write-Host "You can download it from: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
        exit 1
    }

    Write-Host "Found psql: $($psqlPath.Source)" -ForegroundColor Green
    Write-Host ""

    # Migration 1: Image Tables
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Step 1/2: Creating Image Tables" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    $imageResult = psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $imageSqlFile 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Image tables created successfully!" -ForegroundColor Green
        Write-Host ""
    } else {
        Write-Host "✗ Image tables migration failed!" -ForegroundColor Red
        Write-Host $imageResult -ForegroundColor Red
        Write-Host ""
        throw "Image migration failed"
    }

    # Migration 2: Video Tables
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Step 2/2: Creating Video Tables" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    $videoResult = psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $videoSqlFile 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Video tables created successfully!" -ForegroundColor Green
        Write-Host ""
    } else {
        Write-Host "✗ Video tables migration failed!" -ForegroundColor Red
        Write-Host $videoResult -ForegroundColor Red
        Write-Host ""
        throw "Video migration failed"
    }

    # Success summary
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "ALL MIGRATIONS COMPLETED SUCCESSFULLY!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Created Image Tables:" -ForegroundColor Yellow
    Write-Host "  ✓ __production_image" -ForegroundColor Gray
    Write-Host "  ✓ __person_image" -ForegroundColor Gray
    Write-Host "  ✓ __work_image" -ForegroundColor Gray
    Write-Host "  ✓ __institution_image" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Created Video Tables:" -ForegroundColor Yellow
    Write-Host "  ✓ __production_video" -ForegroundColor Gray
    Write-Host "  ✓ __person_video" -ForegroundColor Gray
    Write-Host "  ✓ __work_video" -ForegroundColor Gray
    Write-Host "  ✓ __institution_video" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Next Steps:" -ForegroundColor Cyan
    Write-Host "  1. Restart your application backend" -ForegroundColor White
    Write-Host "  2. Test image upload functionality" -ForegroundColor White
    Write-Host "  3. Test video URL addition functionality" -ForegroundColor White
    Write-Host "  4. Verify gallery displays both images and videos" -ForegroundColor White
    Write-Host ""

} catch {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "MIGRATION FAILED!" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "Some tables may have been created. Check your database." -ForegroundColor Yellow
    Write-Host ""
    exit 1
} finally {
    # Clear the password from environment
    $env:PGPASSWORD = $null
}

Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
