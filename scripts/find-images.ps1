# Script pentru a gasi imaginile pe server
Write-Host "=== Cautam imagini pe server ===" -ForegroundColor Cyan
Write-Host ""

# Verifica mai multe locatii posibile
$searchScript = @'
echo "=== Verificam structura /media ==="
ls -la /media/ 2>/dev/null || echo "Nu exista /media"
echo ""

echo "=== Verificam /media/d ==="
ls -la /media/d/ 2>/dev/null || echo "Nu exista /media/d"
echo ""

echo "=== Verificam /media/d/DATA ==="
ls -la /media/d/DATA/ 2>/dev/null || echo "Nu exista /media/d/DATA"
echo ""

echo "=== Cautam directoare care contin imagini ==="
find /home/padure -type f \( -name "*.jpg" -o -name "*.png" -o -name "*.jpeg" -o -name "*.gif" \) 2>/dev/null | head -20
echo ""

echo "=== Cautam in /var/www ==="
find /var/www -type f \( -name "*.jpg" -o -name "*.png" -o -name "*.jpeg" -o -name "*.gif" \) 2>/dev/null | head -20
echo ""

echo "=== Cautam in /opt ==="
find /opt -type f \( -name "*.jpg" -o -name "*.png" -o -name "*.jpeg" -o -name "*.gif" \) 2>/dev/null | head -20
echo ""

echo "=== Cautam in /srv ==="
find /srv -type f \( -name "*.jpg" -o -name "*.png" -o -name "*.jpeg" -o -name "*.gif" \) 2>/dev/null | head -20
'@

Write-Host "Conectare la server si cautare imagini..." -ForegroundColor Yellow
ssh -p 32122 padure@194.102.35.244 $searchScript

Write-Host ""
Write-Host "=== Gata! ===" -ForegroundColor Green
