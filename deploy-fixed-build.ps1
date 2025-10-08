# Deploy Fixed Build to Production Server
# Copiază fișierele cu fix-ul pe serverul de producție

$serverIP = "194.102.35.244"
$serverPath = "/opt/performing-arts"
$localBuildPath = "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\build"

Write-Host "=== Deploy Fixed Build Script ===" -ForegroundColor Green
Write-Host "Local build path: $localBuildPath" -ForegroundColor Yellow
Write-Host "Server: $serverIP" -ForegroundColor Yellow
Write-Host "Server path: $serverPath" -ForegroundColor Yellow

# Verifică dacă folderul build există local
if (-not (Test-Path $localBuildPath)) {
    Write-Host "ERROR: Build folder not found at $localBuildPath" -ForegroundColor Red
    exit 1
}

# Verifică fișierele în build
$jsFiles = Get-ChildItem "$localBuildPath\static\js\*.js"
Write-Host "`nFișiere JavaScript în build local:" -ForegroundColor Cyan
foreach ($file in $jsFiles) {
    Write-Host "  - $($file.Name) ($([math]::Round($file.Length/1KB)) KB)" -ForegroundColor White
}

# Verifică index.html pentru referințele actuale
$indexPath = "$localBuildPath\index.html"
if (Test-Path $indexPath) {
    $indexContent = Get-Content $indexPath -Raw
    Write-Host "`nReferințe JavaScript în index.html:" -ForegroundColor Cyan
    $jsRefs = $indexContent | Select-String 'static/js/main\.[a-f0-9]+\.js' -AllMatches
    foreach ($match in $jsRefs.Matches) {
        Write-Host "  - $($match.Value)" -ForegroundColor White
    }
}

Write-Host "`n=== COMENZI PENTRU DEPLOYMENT MANUAL ===" -ForegroundColor Magenta

Write-Host "`n1. Pentru a copia prin SCP (dacă SSH funcționează):" -ForegroundColor Yellow
Write-Host "   scp -r `"$localBuildPath\static\js\*`" padure@$serverIP`:$serverPath/static/js/" -ForegroundColor White
Write-Host "   scp `"$localBuildPath\index.html`" padure@$serverIP`:$serverPath/" -ForegroundColor White

Write-Host "`n2. Pentru a copia prin SFTP:" -ForegroundColor Yellow
Write-Host "   - Folosiți WinSCP sau FileZilla" -ForegroundColor White
Write-Host "   - Conectați-vă la $serverIP" -ForegroundColor White
Write-Host "   - Navigați la $serverPath" -ForegroundColor White
Write-Host "   - Copiați fișierele din $localBuildPath" -ForegroundColor White

Write-Host "`n3. Pentru verificare pe server:" -ForegroundColor Yellow
Write-Host "   ls -la /opt/performing-arts/static/js/" -ForegroundColor White
Write-Host "   cat /opt/performing-arts/index.html | grep 'static/js/main'" -ForegroundColor White

Write-Host "`n=== ÎNCERCARE AUTOMATĂ SCP ===" -ForegroundColor Magenta

try {
    Write-Host "Încerc să copiez fișierele prin SCP..." -ForegroundColor Yellow
    
    # Încercă să copieze fișierele JavaScript
    $scpJsCommand = "scp -o ConnectTimeout=10 `"$localBuildPath\static\js\*`" padure@$serverIP`:$serverPath/static/js/"
    Write-Host "Comandă: $scpJsCommand" -ForegroundColor Gray
    Invoke-Expression $scpJsCommand
    
    # Încercă să copieze index.html
    $scpIndexCommand = "scp -o ConnectTimeout=10 `"$localBuildPath\index.html`" padure@$serverIP`:$serverPath/"
    Write-Host "Comandă: $scpIndexCommand" -ForegroundColor Gray
    Invoke-Expression $scpIndexCommand
    
    Write-Host "SUCCESS: Fișierele au fost copiate cu succes!" -ForegroundColor Green
    
} catch {
    Write-Host "WARNING: SCP automat a eșuat. Folosiți metodele manuale de mai sus." -ForegroundColor Red
    Write-Host "Eroare: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== FIȘIERE CARE TREBUIE COPIATE ===" -ForegroundColor Magenta
Write-Host "Sursa: $localBuildPath" -ForegroundColor White
Write-Host "Destinația: $serverPath pe $serverIP" -ForegroundColor White
Write-Host "Fișiere importante:" -ForegroundColor Yellow
Write-Host "  ✓ static/js/main.5f035f53.js (cu fix-ul useDesignSettings)" -ForegroundColor Green
Write-Host "  ✓ static/js/main.5f035f53.js.LICENSE.txt" -ForegroundColor Green  
Write-Host "  ✓ index.html (cu referința actualizată)" -ForegroundColor Green

Write-Host "`nDupă deployment, verificați pe server că fix-ul funcționează!" -ForegroundColor Cyan
