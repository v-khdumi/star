# Script pentru rebuild și deploy aplicație Docker
# Rulează LOCAL pentru a crea build-ul, apoi transferă pe server

Write-Host "`n🚀 Starting Production Build Process..." -ForegroundColor Cyan

# Step 1: Build local
Write-Host "`n📦 Step 1: Building React application..." -ForegroundColor Yellow
Set-Location "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

try {
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "Build failed!"
    }
    Write-Host "✅ Build successful!" -ForegroundColor Green
} catch {
    Write-Host "❌ Build failed: $_" -ForegroundColor Red
    exit 1
}

# Step 2: Creează arhivă pentru transfer
Write-Host "`n📦 Step 2: Creating deployment archive..." -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$archiveName = "build-$timestamp.zip"

if (Test-Path "build-deploy.zip") {
    Remove-Item "build-deploy.zip" -Force
}

Compress-Archive -Path "build\*" -DestinationPath "build-deploy.zip" -Force
Write-Host "✅ Archive created: build-deploy.zip" -ForegroundColor Green

# Step 3: Instrucțiuni pentru transfer pe server
Write-Host "`n📋 Next Steps (pe server 194.102.35.244):" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Gray

Write-Host "`n1️⃣  Transferă build-deploy.zip pe server:" -ForegroundColor Yellow
Write-Host "   scp build-deploy.zip user@194.102.35.244:/path/to/app/" -ForegroundColor White

Write-Host "`n2️⃣  Conectează-te la server:" -ForegroundColor Yellow
Write-Host "   ssh user@194.102.35.244" -ForegroundColor White

Write-Host "`n3️⃣  Pe server, rulează:" -ForegroundColor Yellow
Write-Host "   cd /path/to/app" -ForegroundColor White
Write-Host "   unzip -o build-deploy.zip -d server/public" -ForegroundColor White
Write-Host "   docker-compose restart" -ForegroundColor White

Write-Host "`n✅ Build local finalizat! Urmează pașii de mai sus pentru deploy." -ForegroundColor Green
Write-Host "=" * 60 -ForegroundColor Gray
