# Quick deployment script pentru STAR Application

$SERVER_IP = "194.102.35.244"
$SERVER_PORT = "32122"
$SERVER_USER = "padure"
$APP_DIR = "/opt/performing-arts"

Write-Host "🚀 STAR Application Quick Deploy" -ForegroundColor Yellow
Write-Host "=================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "Server: ${SERVER_IP}:${SERVER_PORT}" -ForegroundColor Gray
Write-Host "App Directory: ${APP_DIR}" -ForegroundColor Gray
Write-Host ""

# Verifică dacă există build
if (!(Test-Path "build")) {
    Write-Host "❌ Build folder not found. Running build first..." -ForegroundColor Red
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Build failed!" -ForegroundColor Red
        exit 1
    }
}

Write-Host "🔧 Uploading files to server..." -ForegroundColor Cyan

# Upload build folder
Write-Host "📁 Uploading build folder..." -ForegroundColor Gray
scp -P $SERVER_PORT -r build "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"

# Upload docker files
Write-Host "🐳 Uploading Docker files..." -ForegroundColor Gray
scp -P $SERVER_PORT docker-compose.production.yml "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"
scp -P $SERVER_PORT Dockerfile.production "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"

# Upload package.json
Write-Host "📦 Uploading package.json..." -ForegroundColor Gray
scp -P $SERVER_PORT package.json "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"

Write-Host "🔄 Restarting application on server..." -ForegroundColor Cyan

# Restart application
$commands = @(
    "cd ${APP_DIR}",
    "docker-compose -f docker-compose.production.yml down",
    "docker-compose -f docker-compose.production.yml up -d --build"
)

$commandString = $commands -join " && "
ssh -p $SERVER_PORT "${SERVER_USER}@${SERVER_IP}" "$commandString"

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Deployment completed successfully!" -ForegroundColor Green
    Write-Host "🌐 Application should be available at: http://${SERVER_IP}:8081" -ForegroundColor Green
} else {
    Write-Host "❌ Deployment failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
