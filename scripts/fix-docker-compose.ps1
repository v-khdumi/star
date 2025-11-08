# Script pentru a crea docker-compose corect pentru server
Write-Host "`n🔧 Creating clean docker-compose.production.yml..." -ForegroundColor Cyan

Set-Location "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

# Verifică dacă fișierul CLEAN există
if (Test-Path "docker-compose.production-CLEAN.yml") {
    # Copiază peste cel vechi
    Copy-Item "docker-compose.production-CLEAN.yml" "docker-compose.production.yml" -Force
    Write-Host "✅ docker-compose.production.yml updated!" -ForegroundColor Green
    
    # Validează YAML
    Write-Host "`n🧪 Validating YAML syntax..." -ForegroundColor Yellow
    try {
        docker-compose -f docker-compose.production.yml config | Out-Null
        Write-Host "✅ YAML is valid!" -ForegroundColor Green
    } catch {
        Write-Host "⚠️  Cannot validate locally (Docker might not be running)" -ForegroundColor Yellow
    }
    
    Write-Host "`n📤 NEXT STEPS:" -ForegroundColor Cyan
    Write-Host "   1. Copiază docker-compose.production.yml pe server" -ForegroundColor White
    Write-Host "   2. Înlocuiește fișierul vechi de pe server" -ForegroundColor White
    Write-Host "   3. Pe server, rulează:" -ForegroundColor White
    Write-Host "      docker-compose -f docker-compose.production.yml down" -ForegroundColor Yellow
    Write-Host "      docker-compose -f docker-compose.production.yml up -d --build" -ForegroundColor Yellow
    
} else {
    Write-Host "❌ docker-compose.production-CLEAN.yml not found!" -ForegroundColor Red
}
