# Build simplu React pentru transfer manual pe server
Write-Host "`n🔨 Building React application..." -ForegroundColor Cyan

Set-Location "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

# Step 1: Build
Write-Host "`n📦 Step 1: Building..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Build successful!" -ForegroundColor Green

# Step 2: Creează arhivă
Write-Host "`n📦 Step 2: Creating archive..." -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$archiveName = "build-$timestamp.zip"

if (Test-Path "build-deploy.zip") {
    Remove-Item "build-deploy.zip" -Force
}

Compress-Archive -Path "build\*" -DestinationPath "build-deploy.zip" -Force
Write-Host "✅ Archive created: build-deploy.zip ($((Get-Item build-deploy.zip).Length / 1MB) MB)" -ForegroundColor Green

# Step 3: Instrucțiuni
Write-Host "`n📤 NEXT STEPS:" -ForegroundColor Cyan
Write-Host "=" * 70 -ForegroundColor Gray

Write-Host "`n1️⃣  Transferă build-deploy.zip pe server 194.102.35.244" -ForegroundColor Yellow
Write-Host "   Folosește:" -ForegroundColor White
Write-Host "   • USB stick" -ForegroundColor Gray
Write-Host "   • Partajare rețea" -ForegroundColor Gray
Write-Host "   • FTP/SFTP (dacă disponibil)" -ForegroundColor Gray
Write-Host "   • Email/cloud storage" -ForegroundColor Gray

Write-Host "`n2️⃣  Pe server, extrage în:" -ForegroundColor Yellow
Write-Host "   /path/to/app/server/public/" -ForegroundColor White
Write-Host "   (Înlocuiește conținutul vechi)" -ForegroundColor Gray

Write-Host "`n3️⃣  Restart container Docker:" -ForegroundColor Yellow
Write-Host "   docker-compose restart performing-arts-app" -ForegroundColor White
Write-Host "   SAU" -ForegroundColor Gray
Write-Host "   docker restart performing-arts-app" -ForegroundColor White

Write-Host "`n4️⃣  Verifică:" -ForegroundColor Yellow
Write-Host "   http://194.102.35.244:8081" -ForegroundColor White

Write-Host "`n" + "=" * 70 -ForegroundColor Gray

Write-Host "`n📁 Fișier gata pentru transfer:" -ForegroundColor Green
Write-Host "   $(Get-Location)\build-deploy.zip" -ForegroundColor Yellow
