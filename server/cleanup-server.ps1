# Cleanup Script pentru Server Node.js
# Acest script oprește toate procesele Node.js și curăță conexiunile SSH

Write-Host "🧹 Starting server cleanup..." -ForegroundColor Cyan
Write-Host ""

# 1. Oprește toate procesele Node.js
Write-Host "🛑 Stopping all Node.js processes..." -ForegroundColor Yellow
$nodeProcesses = Get-Process -Name node -ErrorAction SilentlyContinue

if ($nodeProcesses) {
    foreach ($proc in $nodeProcesses) {
        Write-Host "  💥 Killing Node.js PID: $($proc.Id) (Memory: $([math]::Round($proc.WorkingSet64/1MB, 2))MB)" -ForegroundColor Red
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    }
    Write-Host "✅ All Node.js processes stopped" -ForegroundColor Green
} else {
    Write-Host "✅ No Node.js processes found" -ForegroundColor Green
}

Write-Host ""

# 2. Verifică conexiunile SSH active
Write-Host "🔍 Checking SSH connections..." -ForegroundColor Yellow
$sshConnections = Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 32122 }

if ($sshConnections) {
    Write-Host "⚠️  Found $($sshConnections.Count) SSH connection(s) to port 32122" -ForegroundColor Yellow
    foreach ($conn in $sshConnections) {
        Write-Host "  📡 Connection: $($conn.LocalAddress):$($conn.LocalPort) -> $($conn.RemoteAddress):$($conn.RemotePort)" -ForegroundColor Gray
    }
} else {
    Write-Host "✅ No SSH connections found" -ForegroundColor Green
}

Write-Host ""

# 3. Verifică porturile PostgreSQL tunnel
Write-Host "🔍 Checking PostgreSQL tunnel ports..." -ForegroundColor Yellow
$tunnelPorts = @(17159, 21864, 5432)
$busyPorts = @()

foreach ($port in $tunnelPorts) {
    $connection = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($connection) {
        $busyPorts += $port
        Write-Host "  ⚠️  Port $port is in use by PID: $($connection.OwningProcess)" -ForegroundColor Yellow
    }
}

if ($busyPorts.Count -eq 0) {
    Write-Host "✅ All PostgreSQL tunnel ports are free" -ForegroundColor Green
} else {
    Write-Host "⚠️  $($busyPorts.Count) port(s) in use: $($busyPorts -join ', ')" -ForegroundColor Yellow
}

Write-Host ""

# 4. Așteptare pentru ca sistemul să elibereze resursele
Write-Host "⏳ Waiting 3 seconds for resources to be released..." -ForegroundColor Cyan
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "✅ Cleanup complete! You can now start the server." -ForegroundColor Green
Write-Host ""
Write-Host "To start the server, run:" -ForegroundColor Cyan
Write-Host "  node index.js" -ForegroundColor White
