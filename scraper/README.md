# LordsFX Scraper Service

Universal forex data collector with Playwright, Bottleneck rate limiting, and multi-source aggregation.

## Features

- ✅ Playwright browser automation with full DOM wait
- ✅ Bottleneck rate limiting (≤1 req/sec per host)
- ✅ robots.txt compliance
- ✅ 60-second HTML caching
- ✅ Automatic retry on failures
- ✅ Multi-source data collection (Investing.com, Yahoo Finance, TradingView, FXStreet, DailyFX)
- ✅ Unified JSON output with averaged sentiment
- ✅ Buy/Sell/Neutral signal generation with confidence %

## Installation

```bash
npm install
npm run install-browsers
```

## Usage

### Start the service:
```bash
npm run dev
```

### Generate a signal:
```bash
curl -X POST http://localhost:8001/api/signal \
  -H "Content-Type: application/json" \
  -d '{"symbol":"EURUSD"}'
```

### Response format:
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
  "timestamp": 1699012345678,
  "analysis": "📊 Signal: BUY (75% confidence)..."
}
```

## Supported Platforms

1. **Investing.com** - Price, change%, sentiment
2. **Yahoo Finance** - Price, change%
3. **TradingView** - Price, change%
4. **FXStreet** - Price, change%, sentiment
5. **DailyFX** - Price, sentiment

## Integration

Use from your main FastAPI backend:

```python
import httpx

async def get_web_signal(symbol: str):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://localhost:8001/api/signal",
            json={"symbol": symbol}
        )
        return response.json()
```
