# PowerShell Script to Create Video Gallery Tables
# Run this script to set up video tables in the database

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Video Gallery Tables Migration" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if SQL file exists
$sqlFile = Join-Path $PSScriptRoot "create-video-gallery-tables.sql"
if (-not (Test-Path $sqlFile)) {
    Write-Host "ERROR: SQL file not found: $sqlFile" -ForegroundColor Red
    exit 1
}

Write-Host "SQL file found: $sqlFile" -ForegroundColor Green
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
$confirm = Read-Host "Proceed with migration? (yes/no)"
if ($confirm -ne "yes") {
    Write-Host "Migration cancelled." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Starting migration..." -ForegroundColor Cyan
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

    # Execute the SQL file
    Write-Host "Executing SQL migration..." -ForegroundColor Cyan
    $result = psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $sqlFile 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "Migration completed successfully!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Created tables:" -ForegroundColor Yellow
        Write-Host "  - __production_video" -ForegroundColor Gray
        Write-Host "  - __person_video" -ForegroundColor Gray
        Write-Host "  - __work_video" -ForegroundColor Gray
        Write-Host "  - __institution_video" -ForegroundColor Gray
        Write-Host ""
        Write-Host "You can now use video URL functionality in the application." -ForegroundColor Green
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Red
        Write-Host "Migration failed!" -ForegroundColor Red
        Write-Host "========================================" -ForegroundColor Red
        Write-Host ""
        Write-Host "Error output:" -ForegroundColor Yellow
        Write-Host $result -ForegroundColor Red
        Write-Host ""
        exit 1
    }

} catch {
    Write-Host ""
    Write-Host "ERROR: An exception occurred during migration" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    exit 1
} finally {
    # Clear the password from environment
    $env:PGPASSWORD = $null
}

Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
