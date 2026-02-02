# =============================================================================
# PRE-DEPLOY VERIFICATION SCRIPT
# =============================================================================
# Verifică că toate dependențele sunt OK înainte de deploy
# =============================================================================

Write-Host "`n========================================" -ForegroundColor Blue
Write-Host "  🔍 PRE-DEPLOY VERIFICATION" -ForegroundColor Blue
Write-Host "========================================`n" -ForegroundColor Blue

$AllChecksPass = $true

# Check 1: Node.js și npm
Write-Host "[1/8] Checking Node.js and npm..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    $npmVersion = npm --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✅ Node.js: $nodeVersion" -ForegroundColor Green
        Write-Host "  ✅ npm: $npmVersion" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Node.js/npm not available!" -ForegroundColor Red
        $AllChecksPass = $false
    }
} catch {
    Write-Host "  ❌ Node.js/npm not available!" -ForegroundColor Red
    $AllChecksPass = $false
}

# Check 2: Dependencies instalate
Write-Host "`n[2/8] Checking dependencies..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "  ✅ Frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ❌ Frontend dependencies missing! Run: npm install" -ForegroundColor Red
    $AllChecksPass = $false
}

if (Test-Path "server/node_modules") {
    Write-Host "  ✅ Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ❌ Backend dependencies missing! Run: cd server ; npm install" -ForegroundColor Red
    $AllChecksPass = $false
}

# Check 3: Build test
Write-Host "`n[3/8] Testing build process..." -ForegroundColor Yellow
try {
    Write-Host "  - Running npm run build..." -ForegroundColor Gray
    $env:CI = "true"
    $env:GENERATE_SOURCEMAP = "false"
    npm run build --silent 2>&1 | Out-Null
    
    if ($LASTEXITCODE -eq 0 -and (Test-Path "build")) {
        Write-Host "  ✅ Build successful" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Build failed!" -ForegroundColor Red
        $AllChecksPass = $false
    }
} catch {
    Write-Host "  ❌ Build error!" -ForegroundColor Red
    $AllChecksPass = $false
}

# Check 4: Docker (optional)
Write-Host "`n[4/8] Checking Docker availability..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✅ Docker available: $dockerVersion" -ForegroundColor Green
    } else {
        Write-Host "  ⚠️  Docker not available (will use classic deploy)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ⚠️  Docker not available (will use classic deploy)" -ForegroundColor Yellow
}

# Check 5: SSH connection
Write-Host "`n[5/8] Testing SSH connection..." -ForegroundColor Yellow
try {
    $testResult = ssh -p 32122 -o ConnectTimeout=5 -o BatchMode=yes padure@194.102.35.244 "echo 'SSH OK'" 2>&1
    if ($testResult -like "*SSH OK*") {
        Write-Host "  ✅ SSH connection successful" -ForegroundColor Green
    } else {
        Write-Host "  ❌ SSH connection failed!" -ForegroundColor Red
        Write-Host "  Make sure SSH key is configured" -ForegroundColor Gray
        $AllChecksPass = $false
    }
} catch {
    Write-Host "  ❌ SSH connection error!" -ForegroundColor Red
    $AllChecksPass = $false
}

# Check 6: Server Docker
Write-Host "`n[6/8] Checking server Docker..." -ForegroundColor Yellow
try {
    $serverDockerResult = ssh -p 32122 -o ConnectTimeout=5 padure@194.102.35.244 "docker --version" 2>&1
    if ($serverDockerResult -like "*Docker version*") {
        Write-Host "  ✅ Server Docker available" -ForegroundColor Green
    } else {
        Write-Host "  ⚠️  Server Docker not available (will use classic deploy)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ⚠️  Cannot check server Docker" -ForegroundColor Yellow
}

# Check 7: Current application status
Write-Host "`n[7/8] Checking current application..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://194.102.35.244:8081/" -TimeoutSec 5 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "  ✅ Application currently running" -ForegroundColor Green
    }
} catch {
    Write-Host "  ⚠️  Application not responding (normal if first deploy)" -ForegroundColor Yellow
}

# Check 8: Required files
Write-Host "`n[8/8] Checking required files..." -ForegroundColor Yellow
$RequiredFiles = @(
    "package.json",
    "server/package.json",
    "server/index.js",
    "Dockerfile",
    "docker-compose.production.yml"
)

foreach ($file in $RequiredFiles) {
    if (Test-Path $file) {
        Write-Host "  ✅ $file" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Missing: $file" -ForegroundColor Red
        $AllChecksPass = $false
    }
}

# Final result
Write-Host "`n========================================" -ForegroundColor Blue
if ($AllChecksPass) {
    Write-Host "  ✅ ALL CHECKS PASSED!" -ForegroundColor Green
    Write-Host "  Ready for deployment!" -ForegroundColor Green
    Write-Host "========================================`n" -ForegroundColor Blue
    
    Write-Host "Recommended deployment commands:" -ForegroundColor Cyan
    Write-Host "  - .\deploy-quick.ps1          (auto-detect best method)" -ForegroundColor White
    Write-Host "  - .\deploy-to-container.ps1   (Docker deployment)" -ForegroundColor White
    Write-Host "  - .\deploy-production.ps1     (Classic deployment)" -ForegroundColor White
    
} else {
    Write-Host "  ❌ SOME CHECKS FAILED!" -ForegroundColor Red
    Write-Host "  Fix issues before deployment!" -ForegroundColor Red
    Write-Host "========================================`n" -ForegroundColor Blue
      Write-Host "Common fixes:" -ForegroundColor Yellow
    Write-Host "  - npm install" -ForegroundColor White
    Write-Host "  - cd server ; npm install" -ForegroundColor White
    Write-Host "  - Configure SSH key for 194.102.35.244" -ForegroundColor White
    exit 1
}

Write-Host ""
