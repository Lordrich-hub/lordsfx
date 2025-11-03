# LordsFX - Multi-Service Startup Script
Write-Host "🚀 Starting LordsFX Services..." -ForegroundColor Cyan
Write-Host ""

# Function to check if port is in use
function Test-Port {
    param($Port)
    try {
        $connection = Test-NetConnection -ComputerName localhost -Port $Port -WarningAction SilentlyContinue
        return $connection.TcpTestSucceeded
    } catch {
        return $false
    }
}

# Kill processes on ports if already running
$ports = @(8000, 8001, 3000)
foreach ($port in $ports) {
    if (Test-Port $port) {
        Write-Host "⚠️  Port $port is in use. Attempting to free it..." -ForegroundColor Yellow
        $proc = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
        if ($proc) {
            Stop-Process -Id $proc -Force -ErrorAction SilentlyContinue
            Start-Sleep -Seconds 2
        }
    }
}

Write-Host ""
Write-Host "📦 Installing dependencies..." -ForegroundColor Green

# Install Python dependencies
Write-Host "  • Installing Python packages..." -ForegroundColor Gray
Set-Location "$PSScriptRoot"
& "C:\Users\Lenovo\AppData\Local\Programs\Python\Python313\python.exe" -m pip install -r server/requirements.txt --quiet

# Install scraper dependencies (if not already installed)
if (-not (Test-Path "scraper/node_modules")) {
    Write-Host "  • Installing scraper packages..." -ForegroundColor Gray
    Set-Location "$PSScriptRoot/scraper"
    npm install --silent
    npm run install-browsers --silent
}

# Install frontend dependencies (if not already installed)
if (-not (Test-Path "web/node_modules")) {
    Write-Host "  • Installing frontend packages..." -ForegroundColor Gray
    Set-Location "$PSScriptRoot/web"
    npm install --legacy-peer-deps --silent
}

Set-Location "$PSScriptRoot"

Write-Host ""
Write-Host "🎯 Starting services..." -ForegroundColor Green
Write-Host ""

# Start Python backend (port 8000)
Write-Host "  1️⃣  FastAPI Backend (http://localhost:8000)" -ForegroundColor Cyan
$backend = Start-Process -FilePath "C:\Users\Lenovo\AppData\Local\Programs\Python\Python313\python.exe" `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--app-dir", "server" `
    -WorkingDirectory $PSScriptRoot `
    -PassThru `
    -NoNewWindow

Start-Sleep -Seconds 3

# Start Node.js scraper service (port 8001)
Write-Host "  2️⃣  Web Scraper Service (http://localhost:8001)" -ForegroundColor Cyan
$scraper = Start-Process -FilePath "npm" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory "$PSScriptRoot/scraper" `
    -PassThru `
    -NoNewWindow

Start-Sleep -Seconds 5

# Start Next.js frontend (port 3000)
Write-Host "  3️⃣  Next.js Frontend (http://localhost:3000)" -ForegroundColor Cyan
$frontend = Start-Process -FilePath "npm" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory "$PSScriptRoot/web" `
    -PassThru `
    -NoNewWindow

Start-Sleep -Seconds 8

Write-Host ""
Write-Host "✅ All services are running!" -ForegroundColor Green
Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "📡 Service URLs:" -ForegroundColor Yellow
Write-Host "   • Frontend:  http://localhost:3000" -ForegroundColor White
Write-Host "   • Backend:   http://localhost:8000" -ForegroundColor White
Write-Host "   • Scraper:   http://localhost:8001" -ForegroundColor White
Write-Host "   • API Docs:  http://localhost:8000/docs" -ForegroundColor White
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""
Write-Host "🧪 Test the web scraper:" -ForegroundColor Yellow
Write-Host '   curl -X POST http://localhost:8000/api/web-signal -H "Content-Type: application/json" -d "{\"pair\":\"EURUSD\",\"mode\":\"swing\"}"' -ForegroundColor Gray
Write-Host ""
Write-Host "⚠️  Press Ctrl+C to stop all services" -ForegroundColor Red
Write-Host ""

# Wait for user interrupt
try {
    while ($true) {
        Start-Sleep -Seconds 1
        
        # Check if any process has died
        if ($backend.HasExited) {
            Write-Host "❌ Backend crashed!" -ForegroundColor Red
            break
        }
        if ($scraper.HasExited) {
            Write-Host "❌ Scraper crashed!" -ForegroundColor Red
            break
        }
        if ($frontend.HasExited) {
            Write-Host "❌ Frontend crashed!" -ForegroundColor Red
            break
        }
    }
} finally {
    Write-Host ""
    Write-Host "🛑 Shutting down services..." -ForegroundColor Yellow
    
    if (-not $backend.HasExited) { Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue }
    if (-not $scraper.HasExited) { Stop-Process -Id $scraper.Id -Force -ErrorAction SilentlyContinue }
    if (-not $frontend.HasExited) { Stop-Process -Id $frontend.Id -Force -ErrorAction SilentlyContinue }
    
    Write-Host "👋 All services stopped." -ForegroundColor Green
}
