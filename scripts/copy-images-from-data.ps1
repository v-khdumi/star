# Script pentru a copia imaginile din /media/d/DATA (fara subdirectoare)
Write-Host "=== Copiere imagini de pe server ===" -ForegroundColor Cyan
Write-Host ""

# Directorul local destinatie
$localDir = "C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\migrated-images"

Write-Host "1. Creare director local..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "$localDir\all-images" | Out-Null

Write-Host "2. Copiere imagini din /media/d/DATA..." -ForegroundColor Yellow
Write-Host "   (va cere parola SSH)" -ForegroundColor Gray
Write-Host ""

# Copiaza toate imaginile direct din /media/d/DATA
scp -P 32122 "padure@194.102.35.244:/media/d/DATA/*.tif" "$localDir\all-images\"

Write-Host ""
Write-Host "3. Verificare fisiere copiate..." -ForegroundColor Yellow
$files = Get-ChildItem -Path "$localDir\all-images" -File -ErrorAction SilentlyContinue

if ($files) {
    $imageCount = $files.Count
    Write-Host "   Total imagini copiate: $imageCount" -ForegroundColor Green
    Write-Host ""
    
    Write-Host "=== SUCCESS! ===" -ForegroundColor Green
    Write-Host "Imagini copiate in: $localDir\all-images" -ForegroundColor White
    Write-Host ""
    
    Write-Host "Primele 20 fisiere:" -ForegroundColor Yellow
    $files | Select-Object -First 20 | ForEach-Object {
        $size = [math]::Round($_.Length / 1KB, 2)
        Write-Host "  - $($_.Name) ($size KB)" -ForegroundColor Gray
    }
} else {
    Write-Host "=== ATENTIE! ===" -ForegroundColor Red
    Write-Host "Nu s-au copiat imagini. Verifica:" -ForegroundColor Yellow
    Write-Host "  1. Parola SSH corecta" -ForegroundColor White
    Write-Host "  2. Calea /media/d/DATA exista si contine imagini" -ForegroundColor White
    Write-Host "  3. Userul 'padure' are permisiuni de citire" -ForegroundColor White
}

Write-Host ""
Write-Host "Gata! Acum poti verifica imaginile in: $localDir\all-images" -ForegroundColor Cyan
