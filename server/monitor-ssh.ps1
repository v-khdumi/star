# SSH Connection Monitor
# Monitorizează conexiunea SSH și te anunță când este sigur să pornești serverul

Write-Host ""
Write-Host "🔍 SSH Connection Monitor" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Checking for SSH connections to port 32122..." -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop monitoring" -ForegroundColor Gray
Write-Host ""

$iteration = 1

while ($true) {
    $timestamp = Get-Date -Format "HH:mm:ss"
    
    # Check SSH connection
    $conn = Get-NetTCPConnection -RemotePort 32122 -State Established -ErrorAction SilentlyContinue
    
    if ($conn) {
        Write-Host "[$timestamp] Check #$iteration - ⚠️  SSH connection ACTIVE (LocalPort: $($conn.LocalPort))" -ForegroundColor Yellow
    } else {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "✅ SSH CONNECTION CLEARED!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "It is now safe to start the server!" -ForegroundColor White
        Write-Host ""
        Write-Host "Run this command:" -ForegroundColor Cyan
        Write-Host "  cd `"c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server`"" -ForegroundColor White
        Write-Host "  node index.js" -ForegroundColor White
        Write-Host ""
        break
    }
    
    $iteration++
    Start-Sleep -Seconds 5
}

Write-Host "Monitor stopped." -ForegroundColor Gray
Write-Host ""
