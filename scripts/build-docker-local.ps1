# Script pentru build și testare LOCAL cu Docker
Write-Host "`n🐋 Building Docker image LOCAL..." -ForegroundColor Cyan

# Verifică dacă Docker rulează
try {
    docker --version | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Docker nu este instalat sau nu rulează!"
    }
} catch {
    Write-Host "❌ Docker nu este disponibil: $_" -ForegroundColor Red
    exit 1
}

# Build imagine Docker
Write-Host "`n📦 Building image..." -ForegroundColor Yellow
Set-Location "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

docker-compose -f docker-compose.production.yml build --no-cache

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Build successful!" -ForegroundColor Green
    
    Write-Host "`n🚀 Pornește container-ul local pentru testare:" -ForegroundColor Cyan
    Write-Host "   docker-compose -f docker-compose.production.yml up -d" -ForegroundColor White
    Write-Host "`n👀 Vezi logs:" -ForegroundColor Cyan
    Write-Host "   docker-compose -f docker-compose.production.yml logs -f" -ForegroundColor White
    Write-Host "`n🌐 Testează în browser:" -ForegroundColor Cyan
    Write-Host "   http://localhost:8081" -ForegroundColor White
    
} else {
    Write-Host "❌ Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host "`n📤 Pentru a exporta imaginea pe server:" -ForegroundColor Yellow
Write-Host "   docker save performing-arts-app:latest | gzip > performing-arts-app.tar.gz" -ForegroundColor White
Write-Host "   # Apoi transferă performing-arts-app.tar.gz pe server" -ForegroundColor Gray
