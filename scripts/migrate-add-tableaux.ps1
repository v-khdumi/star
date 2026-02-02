# Run database migration to add tableaux column
# This script uses the backend API (requires backend to be running)

Write-Host "🔄 Running migration: Add tableaux column to __production table" -ForegroundColor Cyan
Write-Host ""

# Check if backend is running
Write-Host "🔍 Checking if backend is running..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3002/health" -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "✅ Backend is running!" -ForegroundColor Green
} catch {
    Write-Host "❌ Backend is NOT running!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please start the backend first:" -ForegroundColor Yellow
    Write-Host '   cd "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server"' -ForegroundColor White
    Write-Host "   node index.js" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host ""
Write-Host "📡 Sending migration request to backend..." -ForegroundColor Cyan

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3002/migrate/add-tableaux" -Method POST -ContentType "application/json" -ErrorAction Stop
    
    if ($response.success) {
        Write-Host ""
        Write-Host "✅ Migration completed successfully!" -ForegroundColor Green
        Write-Host ""
        
        if ($response.alreadyExists) {
            Write-Host "ℹ️  Column already exists, no changes needed." -ForegroundColor Cyan
        } else {
            Write-Host "📊 Column details:" -ForegroundColor Yellow
            Write-Host ($response.columns | ConvertTo-Json -Depth 3)
        }
        
        Write-Host ""
        Write-Host "📝 Next steps:" -ForegroundColor Yellow
        Write-Host "   1. The form is already updated to use this field" -ForegroundColor White
        Write-Host "   2. Test creating/editing a production" -ForegroundColor White
        Write-Host "   3. Verify the 'Tablouri' field saves correctly" -ForegroundColor White
        Write-Host ""
        
    } else {
        Write-Host ""
        Write-Host "❌ Migration failed!" -ForegroundColor Red
        Write-Host $response.error -ForegroundColor Red
        Write-Host ""
        exit 1
    }
    
} catch {
    Write-Host ""
    Write-Host "❌ Request failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    exit 1
}

Write-Host "✨ Done!" -ForegroundColor Green
Write-Host ""
