# 🚀 Quick Deployment Script pentru Server

# Configurare server
$SERVER_IP = "194.102.35.244"
$SERVER_PORT = "32122"
$SERVER_USER = "padure"
$APP_DIR = "/opt/performing-arts"
$APP_URL = "http://194.102.35.244:8081"

# Functii helper
function Write-Status {
    param($Message)
    Write-Host "🔧 $Message" -ForegroundColor Cyan
}

function Write-Success {
    param($Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Error {
    param($Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

# Meniu principal
function Show-Menu {
    Clear-Host
    Write-Host "🚀 STAR Application Deployment Manager" -ForegroundColor Yellow
    Write-Host "=====================================" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Server: ${SERVER_IP}:${SERVER_PORT}" -ForegroundColor Gray
    Write-Host "App URL: $APP_URL" -ForegroundColor Gray
    Write-Host ""
    Write-Host "1. 🔄 Quick Redeploy (restart container)"
    Write-Host "2. 🏗️  Full Rebuild (with --no-cache)"
    Write-Host "3. 📊 Check Status"
    Write-Host "4. 📋 View Logs"
    Write-Host "5. 🧪 Test Application"
    Write-Host "6. 📁 Upload Files to Server"
    Write-Host "7. 🔍 SSH Connect"
    Write-Host "8. 🛑 Stop Application"
    Write-Host "9. ▶️  Start Application"
    Write-Host "0. ❌ Exit"
    Write-Host ""
}

# Functii deployment
function Quick-Redeploy {
    Write-Status "Initiating quick redeploy..."
    
    $commands = @(
        "cd $APP_DIR",
        "docker-compose -f docker-compose.production.yml down",
        "docker-compose -f docker-compose.production.yml up -d",
        "docker ps",
        "sleep 5",
        "curl -I http://localhost:8081/"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Quick redeploy completed!"
    } else {
        Write-Error "Redeploy failed. Check the output above."
    }
}

function Full-Rebuild {
    Write-Status "Initiating full rebuild (this may take a few minutes)..."
    
    $commands = @(
        "cd $APP_DIR",
        "docker-compose -f docker-compose.production.yml down",
        "docker rmi -f performing-arts-app:latest || true",
        "docker-compose -f docker-compose.production.yml build --no-cache",
        "docker-compose -f docker-compose.production.yml up -d",
        "docker ps",
        "sleep 10",
        "curl -I http://localhost:8081/"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Full rebuild completed!"
    } else {
        Write-Error "Rebuild failed. Check the output above."
    }
}

function Check-Status {
    Write-Status "Checking application status..."
    
    $commands = @(
        "cd $APP_DIR",
        "echo '=== Container Status ==='",
        "docker ps",
        "echo ''",
        "echo '=== Application Health ==='",
        "curl -f http://localhost:8081/health || echo 'Health check failed'",
        "echo ''",
        "echo '=== Disk Usage ==='",
        "df -h $APP_DIR",
        "echo ''",
        "echo '=== Memory Usage ==='",
        "docker stats --no-stream --format 'table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}'"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
}

function View-Logs {
    Write-Status "Fetching application logs (last 50 lines)..."
    
    $commands = @(
        "cd $APP_DIR",
        "docker-compose -f docker-compose.production.yml logs --tail=50"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
}

function Test-Application {
    Write-Status "Testing application..."
    
    Write-Host "🌐 Testing URL: $APP_URL"
    
    try {
        $response = Invoke-WebRequest -Uri $APP_URL -Method Head -TimeoutSec 10
        Write-Success "Application is responsive! Status: $($response.StatusCode)"
    } catch {
        Write-Error "Application test failed: $($_.Exception.Message)"
    }
    
    # Test pe server
    $commands = @(
        "cd $APP_DIR",
        "echo '=== Local Server Test ==='",
        "curl -I http://localhost:8081/",
        "echo ''",
        "echo '=== CSS Test ==='",
        "curl -s http://localhost:8081/ | grep -i 'main.*\.css' || echo 'CSS not found'",
        "echo ''",
        "echo '=== Health Check ==='",
        "curl -f http://localhost:8081/health || echo 'Health endpoint failed'"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
}

function Upload-Files {
    Write-Status "File upload utility"
    Write-Host ""
    Write-Host "Current directory: $(Get-Location)"
    Write-Host ""
    Write-Host "Upload options:"
    Write-Host "1. Upload single file"
    Write-Host "2. Upload entire src directory"
    Write-Host "3. Upload build directory"
    Write-Host "4. Upload package.json"
    Write-Host "5. Back to main menu"
    
    $choice = Read-Host "Select upload option (1-5)"
    
    switch ($choice) {
        "1" {
            $file = Read-Host "Enter file path to upload"
            if (Test-Path $file) {
                Write-Status "Uploading $file..."
                scp -P $SERVER_PORT $file "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"
                Write-Success "File uploaded!"
            } else {
                Write-Error "File not found: $file"
            }
        }
        "2" {
            if (Test-Path "src") {
                Write-Status "Uploading src directory..."
                scp -P $SERVER_PORT -r src "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"
                Write-Success "src directory uploaded!"
            } else {
                Write-Error "src directory not found"
            }
        }
        "3" {
            if (Test-Path "build") {
                Write-Status "Uploading build directory..."
                scp -P $SERVER_PORT -r build "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"
                Write-Success "build directory uploaded!"
            } else {
                Write-Error "build directory not found"
            }
        }
        "4" {
            if (Test-Path "package.json") {
                Write-Status "Uploading package.json..."
                scp -P $SERVER_PORT package.json "${SERVER_USER}@${SERVER_IP}:${APP_DIR}/"
                Write-Success "package.json uploaded!"
            } else {
                Write-Error "package.json not found"
            }
        }
        "5" { return }
        default { Write-Error "Invalid option" }
    }
    
    Read-Host "Press Enter to continue"
}

function SSH-Connect {
    Write-Status "Opening SSH connection to server..."
    Write-Host "Use 'exit' to return to this script" -ForegroundColor Yellow
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP"
}

function Stop-Application {
    Write-Status "Stopping application..."
    
    $commands = @(
        "cd $APP_DIR",
        "docker-compose -f docker-compose.production.yml down",
        "docker ps"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
    
    Write-Success "Application stopped!"
}

function Start-Application {
    Write-Status "Starting application..."
    
    $commands = @(
        "cd $APP_DIR",
        "docker-compose -f docker-compose.production.yml up -d",
        "sleep 5",
        "docker ps",
        "curl -I http://localhost:8081/"
    )
    
    $sshCommand = $commands -join " && "
    ssh -p $SERVER_PORT "$SERVER_USER@$SERVER_IP" $sshCommand
    
    Write-Success "Application started!"
}

# Main loop
do {
    Show-Menu
    $choice = Read-Host "Select option (0-9)"
    
    switch ($choice) {
        "1" { Quick-Redeploy; Read-Host "Press Enter to continue" }
        "2" { Full-Rebuild; Read-Host "Press Enter to continue" }
        "3" { Check-Status; Read-Host "Press Enter to continue" }
        "4" { View-Logs; Read-Host "Press Enter to continue" }
        "5" { Test-Application; Read-Host "Press Enter to continue" }
        "6" { Upload-Files }
        "7" { SSH-Connect }
        "8" { Stop-Application; Read-Host "Press Enter to continue" }
        "9" { Start-Application; Read-Host "Press Enter to continue" }
        "0" { 
            Write-Success "Goodbye!"
            exit 0
        }
        default { 
            Write-Error "Invalid option. Please select 0-9"
            Start-Sleep -Seconds 2
        }
    }
} while ($true)
