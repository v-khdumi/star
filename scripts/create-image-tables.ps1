# Create Image Gallery Tables - Migration Script
# This script creates the necessary tables for image galleries

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Image Gallery Tables Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Load environment variables
$envFile = ".env"
if (Test-Path $envFile) {
    Write-Host "✓ Loading .env file..." -ForegroundColor Green
    Get-Content $envFile | ForEach-Object {
        if ($_ -match "^\s*([^#][^=]*)\s*=\s*(.*)$") {
            $name = $matches[1].Trim()
            $value = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($name, $value, "Process")
        }
    }
} else {
    Write-Host "✗ .env file not found!" -ForegroundColor Red
    exit 1
}

# Get database credentials
$DB_HOST = $env:DB_HOST
$DB_PORT = $env:DB_PORT
$DB_NAME = $env:DB_NAME
$DB_USER = $env:DB_USER
$DB_PASSWORD = $env:DB_PASSWORD
$USE_SSH_TUNNEL = $env:USE_SSH_TUNNEL

Write-Host "Database Configuration:" -ForegroundColor Yellow
Write-Host "  Host: $DB_HOST" -ForegroundColor Gray
Write-Host "  Port: $DB_PORT" -ForegroundColor Gray
Write-Host "  Database: $DB_NAME" -ForegroundColor Gray
Write-Host "  User: $DB_USER" -ForegroundColor Gray
Write-Host "  SSH Tunnel: $USE_SSH_TUNNEL" -ForegroundColor Gray
Write-Host ""

# Check if backend is running (for SSH tunnel)
if ($USE_SSH_TUNNEL -eq "true") {
    Write-Host "⚠ SSH Tunnel Mode Detected" -ForegroundColor Yellow
    Write-Host "  Make sure the backend is running!" -ForegroundColor Yellow
    Write-Host "  Backend creates the SSH tunnel automatically." -ForegroundColor Yellow
    Write-Host ""
    
    $response = Read-Host "Is the backend running? (y/n)"
    if ($response -ne "y") {
        Write-Host ""
        Write-Host "Please start the backend first:" -ForegroundColor Cyan
        Write-Host '  cd "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server"' -ForegroundColor Gray
        Write-Host "  node index.js" -ForegroundColor Gray
        Write-Host ""
        exit 1
    }
}

Write-Host "🔄 Running migration..." -ForegroundColor Cyan
Write-Host ""

# Set PGPASSWORD environment variable
$env:PGPASSWORD = $DB_PASSWORD

# Determine connection parameters
if ($USE_SSH_TUNNEL -eq "true") {
    $SSH_LOCAL_PORT = $env:SSH_LOCAL_PORT
    if (-not $SSH_LOCAL_PORT) {
        $SSH_LOCAL_PORT = "5433"
    }
    $CONNECT_HOST = "127.0.0.1"
    $CONNECT_PORT = $SSH_LOCAL_PORT
    Write-Host "  Connecting via SSH tunnel: localhost:$CONNECT_PORT" -ForegroundColor Gray
} else {
    $CONNECT_HOST = $DB_HOST
    $CONNECT_PORT = $DB_PORT
    Write-Host "  Direct connection: ${CONNECT_HOST}:${CONNECT_PORT}" -ForegroundColor Gray
}

# Run migration
$sqlFile = "scripts\create-image-gallery-tables.sql"

if (-not (Test-Path $sqlFile)) {
    Write-Host "✗ Migration file not found: $sqlFile" -ForegroundColor Red
    exit 1
}

Write-Host "  Executing: $sqlFile" -ForegroundColor Gray
Write-Host ""

try {
    # Use psql to run the migration
    $result = & psql -h $CONNECT_HOST -p $CONNECT_PORT -U $DB_USER -d $DB_NAME -f $sqlFile 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Migration completed successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Tables created:" -ForegroundColor Cyan
        Write-Host "  ✓ __production_image" -ForegroundColor Green
        Write-Host "  ✓ __person_image" -ForegroundColor Green
        Write-Host "  ✓ __work_image" -ForegroundColor Green
        Write-Host "  ✓ __institution_image" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Yellow
        Write-Host "  1. Backend is ready to accept image uploads" -ForegroundColor Gray
        Write-Host "  2. Test image upload in the production form" -ForegroundColor Gray
        Write-Host "  3. Check gallery display" -ForegroundColor Gray
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "✗ Migration failed!" -ForegroundColor Red
        Write-Host ""
        Write-Host "Error details:" -ForegroundColor Yellow
        Write-Host $result -ForegroundColor Red
        Write-Host ""
        
        if ($result -match "ECONNREFUSED" -or $result -match "could not connect") {
            Write-Host "💡 Connection Tips:" -ForegroundColor Cyan
            Write-Host "  1. Check if backend is running (for SSH tunnel)" -ForegroundColor Gray
            Write-Host "  2. Verify database credentials in .env" -ForegroundColor Gray
            Write-Host "  3. Check if database server is accessible" -ForegroundColor Gray
        }
        
        exit 1
    }
} catch {
    Write-Host ""
    Write-Host "✗ Error running migration!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    exit 1
} finally {
    # Clear password
    $env:PGPASSWORD = $null
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
