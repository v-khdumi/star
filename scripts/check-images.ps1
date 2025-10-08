# Script simplu pentru a verifica imaginile de pe server
# Ruleaza acest script din PowerShell LOCAL (nu din SSH)

Write-Host "=== Verificare Imagini pe Server ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Conectandu-ne la server..." -ForegroundColor Yellow
Write-Host ""

# Comenzile vor fi executate remote prin SSH
$commands = @"
cd /media/d/DATA && \
echo '=== Directoare disponibile ===' && \
ls -la && \
echo '' && \
echo '=== Primele 10 imagini din institutions/ ===' && \
ls institutions/ | head -10 && \
echo '' && \
echo '=== Primele 10 imagini din persons/ ===' && \
ls persons/ | head -10 && \
echo '' && \
echo '=== Primele 10 imagini din productions/ ===' && \
ls productions/ | head -10 && \
echo '' && \
echo '=== Primele 10 imagini din works/ ===' && \
ls works/ | head -10 && \
echo '' && \
echo '=== Total imagini per tip ===' && \
echo -n 'Institutions: ' && find institutions/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' -o -name '*.gif' \) 2>/dev/null | wc -l && \
echo -n 'Persons: ' && find persons/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' -o -name '*.gif' \) 2>/dev/null | wc -l && \
echo -n 'Productions: ' && find productions/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' -o -name '*.gif' \) 2>/dev/null | wc -l && \
echo -n 'Works: ' && find works/ -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.jpeg' -o -name '*.gif' \) 2>/dev/null | wc -l
"@

Write-Host "Executam comenzile pe server..." -ForegroundColor Green
Write-Host ""

# Executa SSH cu toate comenzile
ssh -p 32122 padure@194.102.35.244 $commands

Write-Host ""
Write-Host "=== Gata! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Daca ai vazut imagini, poti continua cu:" -ForegroundColor Yellow
Write-Host "  .\scripts\test-migrate-images.ps1" -ForegroundColor White
Write-Host ""
