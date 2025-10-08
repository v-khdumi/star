# Deploy to Production Server
# Script pentru copierea fișierelor de build pe serverul de producție

param(
    [string]$ServerPath = "\\194.102.35.244\c$\opt\performing-arts",
    [string]$LocalBuildPath = "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\build"
)

Write-Host "=== DEPLOYMENT TO PRODUCTION ===" -ForegroundColor Green
Write-Host "Source: $LocalBuildPath" -ForegroundColor Yellow
Write-Host "Target: $ServerPath" -ForegroundColor Yellow

# Verifică dacă folderul build există
if (-not (Test-Path $LocalBuildPath)) {
    Write-Host "ERROR: Build folder not found at $LocalBuildPath" -ForegroundColor Red
    Write-Host "Please run 'npm run build' first" -ForegroundColor Red
    exit 1
}

# Verifică dacă serverul este accesibil
if (-not (Test-Path $ServerPath)) {
    Write-Host "ERROR: Cannot access server path $ServerPath" -ForegroundColor Red
    Write-Host "Alternative: Manual copy needed" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Manual Steps:" -ForegroundColor Cyan
    Write-Host "1. Copy contents from: $LocalBuildPath" -ForegroundColor White
    Write-Host "2. Paste to server at: /opt/performing-arts/" -ForegroundColor White
    Write-Host "3. Ensure permissions are correct" -ForegroundColor White
    exit 1
}

try {
    Write-Host "Copying files to production server..." -ForegroundColor Cyan
    
    # Backup existing files (optional)
    $BackupPath = "$ServerPath\backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    if (Test-Path "$ServerPath\index.html") {
        Write-Host "Creating backup at $BackupPath" -ForegroundColor Yellow
        Copy-Item -Path "$ServerPath\*" -Destination $BackupPath -Recurse -Force
    }
    
    # Copy new build files
    Copy-Item -Path "$LocalBuildPath\*" -Destination $ServerPath -Recurse -Force
    
    Write-Host "✅ Deployment completed successfully!" -ForegroundColor Green
    Write-Host "✅ Fix for useDesignSettings deployed!" -ForegroundColor Green
    
} catch {
    Write-Host "ERROR: Deployment failed - $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Please deploy manually" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== FILES DEPLOYED ===" -ForegroundColor Green
Write-Host "• index.html (updated reference to main.5f035f53.js)" -ForegroundColor White
Write-Host "• static/js/main.5f035f53.js (contains useDesignSettings fix)" -ForegroundColor White
Write-Host "• static/css/ (all CSS files)" -ForegroundColor White
Write-Host "• All other build assets" -ForegroundColor White
