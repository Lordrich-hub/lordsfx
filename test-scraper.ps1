# Test LordsFX Web Scraper Service

Write-Host "`n🧪 Testing LordsFX Web Scraper..." -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`n" -ForegroundColor DarkGray

# Test 1: Health check
Write-Host "1️⃣  Health Check..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8001/health" -Method GET -UseBasicParsing
    $data = $response.Content | ConvertFrom-Json
    Write-Host "   ✅ Status: $($data.status)" -ForegroundColor Green
    Write-Host "   📅 Timestamp: $($data.timestamp)`n" -ForegroundColor Gray
} catch {
    Write-Host "   ❌ Scraper service not running on port 8001" -ForegroundColor Red
    Write-Host "   💡 Start it with: cd scraper && npx tsx src/index.ts`n" -ForegroundColor Yellow
    exit 1
}

# Test 2: Generate signal for EURUSD
Write-Host "2️⃣  Generating signal for EURUSD..." -ForegroundColor Yellow
try {
    $body = @{ symbol = "EURUSD" } | ConvertTo-Json
    $response = Invoke-WebRequest -Uri "http://localhost:8001/api/signal" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $body `
        -UseBasicParsing `
        -TimeoutSec 90
    
    $signal = $response.Content | ConvertFrom-Json
    
    Write-Host "   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
    Write-Host "   📊 Symbol: $($signal.symbol)" -ForegroundColor White
    Write-Host "   🎯 Signal: $($signal.signal) ($($signal.confidence)% confidence)" -ForegroundColor $(if ($signal.signal -eq 'BUY') { 'Green' } elseif ($signal.signal -eq 'SELL') { 'Red' } else { 'Yellow' })
    Write-Host "   💰 Avg Price: `$$($signal.avgPrice)" -ForegroundColor White
    Write-Host "   📈 Change: $($signal.avgChangePct)%" -ForegroundColor $(if ($signal.avgChangePct -gt 0) { 'Green' } else { 'Red' })
    
    if ($signal.aggregatedIndicators.RSI) {
        Write-Host "   📊 RSI: $($signal.aggregatedIndicators.RSI)" -ForegroundColor Cyan
    }
    
    Write-Host "   🧠 Sentiment: $($signal.aggregatedIndicators.sentimentScore)" -ForegroundColor Magenta
    Write-Host "   📡 Sources: $($signal.sourcesUsed -join ', ')" -ForegroundColor Gray
    Write-Host "   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`n" -ForegroundColor DarkGray
    
    Write-Host "   📝 Analysis:" -ForegroundColor Yellow
    Write-Host "   $($signal.analysis.Replace("`n", "`n   "))`n" -ForegroundColor Gray
    
    Write-Host "   ✅ Test PASSED!" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   💡 This test takes 30-60s as it scrapes multiple sites`n" -ForegroundColor Yellow
}

# Test 3: Test via FastAPI backend (if running)
Write-Host "`n3️⃣  Testing FastAPI integration..." -ForegroundColor Yellow
try {
    $body = @{ pair = "XAUUSD"; mode = "swing" } | ConvertTo-Json
    $response = Invoke-WebRequest -Uri "http://localhost:8000/api/web-signal" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $body `
        -UseBasicParsing `
        -TimeoutSec 90
    
    $result = $response.Content | ConvertFrom-Json
    
    Write-Host "   ✅ FastAPI integration working!" -ForegroundColor Green
    Write-Host "   🎯 Signal: $($result.signal) ($($result.confidence)% confidence)" -ForegroundColor Cyan
    Write-Host "   💰 Price: `$$($result.price)`n" -ForegroundColor White
} catch {
    Write-Host "   ⚠️  FastAPI backend not running on port 8000" -ForegroundColor Yellow
    Write-Host "   💡 Start it with: python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir server`n" -ForegroundColor Gray
}

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "🎉 Testing complete!`n" -ForegroundColor Green
