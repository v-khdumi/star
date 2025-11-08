# ============================================================================
# Script complet pentru Build & Deploy Production
# ============================================================================
# Acest script face:
# 1. Build React production local
# 2. Creează arhivă pentru transfer
# 3. Afișează comenzile exacte pentru server
# ============================================================================

Write-Host "`n" -ForegroundColor Cyan
Write-Host "╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║     STAR - Production Build & Deploy Script                   ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host "`n"

$ErrorActionPreference = "Stop"
$workspaceRoot = "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

try {
    Set-Location $workspaceRoot
    
    # ========================================================================
    # STEP 1: Clean previous builds
    # ========================================================================
    Write-Host "🧹 Step 1: Cleaning previous builds..." -ForegroundColor Yellow
    
    if (Test-Path "build") {
        Remove-Item "build" -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "   ✓ Removed old build folder" -ForegroundColor Gray
    }
    
    if (Test-Path "build-deploy.zip") {
        Remove-Item "build-deploy.zip" -Force -ErrorAction SilentlyContinue
        Write-Host "   ✓ Removed old archive" -ForegroundColor Gray
    }
    
    Write-Host "   ✅ Cleanup complete" -ForegroundColor Green
    
    # ========================================================================
    # STEP 2: Build React application
    # ========================================================================
    Write-Host "`n📦 Step 2: Building React application..." -ForegroundColor Yellow
    
    $env:NODE_ENV = "production"
    $env:GENERATE_SOURCEMAP = "false"
    $env:CI = "false"
    $env:INLINE_RUNTIME_CHUNK = "false"
    
    Write-Host "   • Environment: PRODUCTION" -ForegroundColor Gray
    Write-Host "   • Source maps: DISABLED" -ForegroundColor Gray
    Write-Host "   • Building..." -ForegroundColor Gray
    
    npm run build 2>&1 | Out-Null
    
    if ($LASTEXITCODE -ne 0) {
        throw "React build failed! Check errors above."
    }
    
    if (-not (Test-Path "build\index.html")) {
        throw "Build folder is missing index.html!"
    }
    
    $buildSize = (Get-ChildItem "build" -Recurse | Measure-Object -Property Length -Sum).Sum / 1MB
    Write-Host "   ✅ Build successful! ($([math]::Round($buildSize, 2)) MB)" -ForegroundColor Green
    
    # ========================================================================
    # STEP 3: Create deployment archive
    # ========================================================================
    Write-Host "`n📦 Step 3: Creating deployment archive..." -ForegroundColor Yellow
    
    $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $archiveName = "build-deploy-$timestamp.zip"
    
    Compress-Archive -Path "build\*" -DestinationPath $archiveName -CompressionLevel Optimal -Force
    
    $archiveSize = (Get-Item $archiveName).Length / 1MB
    Write-Host "   ✅ Archive created: $archiveName ($([math]::Round($archiveSize, 2)) MB)" -ForegroundColor Green
    
    # Copy as build-deploy.zip for convenience
    Copy-Item $archiveName "build-deploy.zip" -Force
    Write-Host "   ✅ Also saved as: build-deploy.zip" -ForegroundColor Green
    
    # ========================================================================
    # STEP 4: Display deployment instructions
    # ========================================================================
    Write-Host "`n"
    Write-Host "╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Green
    Write-Host "║                   BUILD SUCCESSFUL! ✅                          ║" -ForegroundColor Green
    Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Green
    
    Write-Host "`n📤 DEPLOYMENT INSTRUCTIONS:" -ForegroundColor Cyan
    Write-Host "═" * 70 -ForegroundColor Gray
    
    Write-Host "`n📁 Archive ready for transfer:" -ForegroundColor Yellow
    Write-Host "   $workspaceRoot\build-deploy.zip" -ForegroundColor White
    
    Write-Host "`n🔄 Transfer to server 194.102.35.244:" -ForegroundColor Yellow
    Write-Host "   (Use your preferred method: USB, network share, FTP, etc.)" -ForegroundColor Gray
    
    Write-Host "`n🖥️  On server, run these commands:" -ForegroundColor Yellow
    Write-Host "   " -NoNewline
    Write-Host "cd /opt/performing-arts" -ForegroundColor White
    Write-Host "   " -NoNewline
    Write-Host "unzip -o build-deploy.zip -d server/public/" -ForegroundColor White
    Write-Host "   " -NoNewline
    Write-Host "docker restart performing-arts-app" -ForegroundColor White
    
    Write-Host "`n🌐 After restart, verify at:" -ForegroundColor Yellow
    Write-Host "   http://194.102.35.244:8081" -ForegroundColor White
    
    Write-Host "`n💡 Quick verification commands:" -ForegroundColor Yellow
    Write-Host "   " -NoNewline
    Write-Host "docker ps | grep performing-arts-app" -ForegroundColor White -NoNewline
    Write-Host "  # Check if running" -ForegroundColor Gray
    Write-Host "   " -NoNewline
    Write-Host "docker logs performing-arts-app --tail 50" -ForegroundColor White -NoNewline
    Write-Host "  # View recent logs" -ForegroundColor Gray
    
    Write-Host "`n═" * 70 -ForegroundColor Gray
    
    # ========================================================================
    # STEP 5: Create server commands file
    # ========================================================================
    $serverCommands = @"
#!/bin/bash
# Server deployment commands for 194.102.35.244
# Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")

cd /opt/performing-arts

echo "🗑️  Clearing old build..."
rm -rf server/public/static
rm -rf server/public/assets
rm -f server/public/index.html
rm -f server/public/asset-manifest.json

echo "📦 Extracting new build..."
unzip -o build-deploy.zip -d server/public/

echo "🔄 Restarting container..."
docker restart performing-arts-app

echo "⏳ Waiting for container to start..."
sleep 3

echo "✅ Checking status..."
docker ps | grep performing-arts-app

echo "📝 Recent logs:"
docker logs performing-arts-app --tail 20

echo ""
echo "🌐 Application should be available at: http://194.102.35.244:8081"
"@
    
    $serverCommands | Out-File -FilePath "deploy-on-server.sh" -Encoding UTF8 -Force
    Write-Host "✅ Server commands saved to: deploy-on-server.sh" -ForegroundColor Green
    
    # ========================================================================
    # Summary
    # ========================================================================
    Write-Host "`n📊 SUMMARY:" -ForegroundColor Cyan
    Write-Host "   • Build size: $([math]::Round($buildSize, 2)) MB" -ForegroundColor White
    Write-Host "   • Archive size: $([math]::Round($archiveSize, 2)) MB" -ForegroundColor White
    Write-Host "   • Files ready: build-deploy.zip, deploy-on-server.sh" -ForegroundColor White
    
    Write-Host "`n✅ Ready for deployment!" -ForegroundColor Green
    Write-Host "`n"
    
} catch {
    Write-Host "`n"
    Write-Host "╔════════════════════════════════════════════════════════════════╗" -ForegroundColor Red
    Write-Host "║                     BUILD FAILED! ❌                            ║" -ForegroundColor Red
    Write-Host "╚════════════════════════════════════════════════════════════════╝" -ForegroundColor Red
    Write-Host "`n❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "`n"
    exit 1
}
