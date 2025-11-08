# Script pentru build COMPLET local (fără Docker)
# După build, copiezi doar folderul build/ pe server

Write-Host "`n🔨 Starting LOCAL production build..." -ForegroundColor Cyan

Set-Location "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

# Set environment variables
$env:NODE_ENV = "production"
$env:GENERATE_SOURCEMAP = "false"
$env:CI = "false"
$env:INLINE_RUNTIME_CHUNK = "false"

# Build
Write-Host "`n📦 Building React application..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ Build successful!" -ForegroundColor Green
    
    # Create archive
    Write-Host "`n📦 Creating deployment archive..." -ForegroundColor Yellow
    if (Test-Path "build-deploy.zip") {
        Remove-Item "build-deploy.zip" -Force
    }
      Compress-Archive -Path "build\*" -DestinationPath "build-deploy.zip" -Force
    $size = (Get-Item "build-deploy.zip").Length / 1MB
    $sizeRounded = [math]::Round($size, 2)
    Write-Host "✅ Archive created: build-deploy.zip ($sizeRounded MB)" -ForegroundColor Green
    
    Write-Host "`n📤 NEXT STEPS:" -ForegroundColor Cyan
    Write-Host "$("=" * 70)" -ForegroundColor Gray
    Write-Host "`n1. Transferă build-deploy.zip pe server:" -ForegroundColor Yellow
    Write-Host "   -> /opt/performing-arts/" -ForegroundColor White
    
    Write-Host "`n2. Pe server, extrage în server/public/:" -ForegroundColor Yellow
    Write-Host "   cd /opt/performing-arts" -ForegroundColor White
    Write-Host "   unzip -o build-deploy.zip -d server/public/" -ForegroundColor White
    
    Write-Host "`n3. Restart containerul:" -ForegroundColor Yellow
    Write-Host "   docker restart performing-arts-app" -ForegroundColor White
    
    Write-Host "`n$("=" * 70)" -ForegroundColor Gray
    
} else {
    Write-Host "`n❌ Build failed!" -ForegroundColor Red
    exit 1
}
