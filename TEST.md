# 🧪 Quick Test - LordsFX Web Scraper

## Test the scraper service directly

### 1. Start the scraper service
```powershell
cd c:\Users\Lenovo\lordsfx\scraper
npx tsx src/index.ts
```

### 2. Test health endpoint
```powershell
curl http://localhost:8001/health
```

### 3. Generate a signal for EURUSD
```powershell
curl -X POST http://localhost:8001/api/signal `
  -H "Content-Type: application/json" `
  -d '{\"symbol\":\"EURUSD\"}'
```

### 4. Test via FastAPI backend
```powershell
# First start the backend:
cd c:\Users\Lenovo\lordsfx
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir server

# Then in another terminal:
curl -X POST http://localhost:8000/api/web-signal `
  -H "Content-Type: application/json" `
  -d '{\"pair\":\"XAUUSD\",\"mode\":\"swing\"}'
```

## Start all services at once

```powershell
.\start-all.ps1
```

This will start:
- FastAPI backend on port 8000
- Web scraper on port 8001
- Next.js frontend on port 3000

Then open http://localhost:3000 in your browser!

## Expected Response

```json
{
  "symbol": "EURUSD",
  "signal": "BUY",
  "confidence": 75,
  "avgPrice": 1.09234,
  "avgChangePct": 0.45,
  "aggregatedIndicators": {
    "RSI": 55.3,
    "sentimentScore": 0.67
  },
  "sourcesUsed": ["Investing.com", "Yahoo Finance"],
  "analysis": "📊 Signal: BUY (75% confidence)...",
  "timestamp": 1699012345678
}
```
