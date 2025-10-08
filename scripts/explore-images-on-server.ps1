# Script pentru a explora imaginile de pe server
# Ruleaza acest script din PowerShell LOCAL (nu din SSH)

Write-Host "=== Exploram structura de imagini de pe server ===" -ForegroundColor Cyan
Write-Host ""

$sshCommand = "ssh -p 32122 padure@194.102.35.244"

Write-Host "Ne conectam la server si listam continutul..." -ForegroundColor Yellow
Write-Host ""

# Creeaza un script temporar bash care va rula pe server
$bashScript = @"
cd /media/d/DATA
echo '=== Structura directoare ==='
ls -la
echo ''
echo '=== Imagini in institutions/ ==='
ls -lh institutions/ | head -20
echo ''
echo 'Total imagini institutions:'
find institutions/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' \) | wc -l
echo ''
echo '=== Imagini in persons/ ==='
ls -lh persons/ | head -20
echo ''
echo 'Total imagini persons:'
find persons/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' \) | wc -l
echo ''
echo '=== Imagini in productions/ ==='
ls -lh productions/ | head -20
echo ''
echo 'Total imagini productions:'
find productions/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' \) | wc -l
echo ''
echo '=== Imagini in works/ ==='
ls -lh works/ | head -20
echo ''
echo 'Total imagini works:'
find works/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' \) | wc -l
"@

# Salveaza scriptul temporar
$tempScript = [System.IO.Path]::GetTempFileName() + ".sh"
$bashScript | Out-File -FilePath $tempScript -Encoding UTF8

Write-Host "Comenzi de executat:" -ForegroundColor Green
Write-Host "1. ssh -p 32122 padure@194.102.35.244" -ForegroundColor White
Write-Host "2. cd /media/d/DATA" -ForegroundColor White
Write-Host "3. ls -la" -ForegroundColor White
Write-Host "4. ls -lh institutions/ | head -20" -ForegroundColor White
Write-Host "5. find institutions/ -type f \( -name '*.jpg' -o -name '*.png' \) | wc -l" -ForegroundColor White
Write-Host ""
Write-Host "Apasa ENTER pentru a te conecta prin SSH..." -ForegroundColor Yellow
Read-Host

# Conecteaza-te la server
& ssh -p 32122 padure@194.102.35.244

Remove-Item $tempScript -ErrorAction SilentlyContinue
