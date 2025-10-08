# Script pentru a copia TOATE imaginile de pe server local
Write-Host "=== Copiere imagini de pe server ===" -ForegroundColor Cyan
Write-Host ""

# Directorul local destinatie
$localDir = "C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\migrated-images"

Write-Host "1. Creare directoare locale..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "$localDir\all-images" | Out-Null

Write-Host "2. Copiere imagini din /opt/uploads..." -ForegroundColor Yellow
Write-Host "   (va cere parola SSH)" -ForegroundColor Gray
Write-Host ""

# Copiaza toate imaginile din /opt/uploads
scp -P 32122 -r "padure@194.102.35.244:/opt/uploads/*" "$localDir\all-images\"

Write-Host ""
Write-Host "3. Verificare fisiere copiate..." -ForegroundColor Yellow
$files = Get-ChildItem -Path "$localDir\all-images" -File -Recurse
$imageCount = ($files | Where-Object { $_.Extension -match '\.(jpg|jpeg|png|gif|tif|tiff)$' }).Count

Write-Host "   Total fisiere: $($files.Count)" -ForegroundColor White
Write-Host "   Imagini: $imageCount" -ForegroundColor Green
Write-Host ""

if ($imageCount -gt 0) {
    Write-Host "=== SUCCESS! ===" -ForegroundColor Green
    Write-Host "Imagini copiate in: $localDir\all-images" -ForegroundColor White
    Write-Host ""
    Write-Host "Primele 10 fisiere:" -ForegroundColor Yellow
    $files | Select-Object -First 10 | ForEach-Object {
        Write-Host "  - $($_.Name)" -ForegroundColor Gray
    }
} else {
    Write-Host "=== ATENTIE! ===" -ForegroundColor Red
    Write-Host "Nu s-au gasit imagini. Verifica:" -ForegroundColor Yellow
    Write-Host "  1. Parola SSH corecta" -ForegroundColor White
    Write-Host "  2. Calea /opt/uploads exista pe server" -ForegroundColor White
}

Write-Host ""
