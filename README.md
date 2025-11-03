# 🔥 LordsFX - AI Forex Signal Generator

A full-stack forex trading bot with **universal web data collection**, multi-source signal aggregation, and GenZ-style AI analysis.

## 🚀 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    LordsFX Platform                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐ │
│  │   Next.js    │◄───┤  FastAPI     │◄───┤  Playwright  │ │
│  │   Frontend   │    │  Backend     │    │  Scraper     │ │
│  │  (Port 3000) │    │ (Port 8000)  │    │ (Port 8001)  │ │
│  └──────────────┘    └──────────────┘    └──────────────┘ │
│         │                    │                    │         │
│         │                    │                    │         │
│         ▼                    ▼                    ▼         │
│  Chat-style UI      Signal Engine      Web Data Collector  │
│  • Pair input       • EMA/RSI/ATR      • Playwright auto   │
│  • Mode selector    • News feeds       • Rate limiting     │
│  • Analysis cards   • GenZ reasoning   • Caching (60s)     │
│  • Copy signals     • Multi-source     • robots.txt check  │
│                                                             │
└─────────────────────────────────────────────────────────────┘

Data Sources: Investing.com, Yahoo Finance, TradingView,
              FXStreet, DailyFX, ExchangeRate.host API
```

## ✨ Features

### 🌐 Universal Web Data Collector
- ✅ **Playwright** browser automation with full DOM wait
- ✅ **Bottleneck** rate limiting (≤1 req/sec per host)
- ✅ **robots.txt** compliance checking
- ✅ **60-second HTML caching** to reduce load
- ✅ **Automatic retries** on failed fetches
- ✅ **Multi-source scraping**: Investing.com, Yahoo Finance, TradingView, FXStreet, DailyFX
- ✅ **Cheerio** data extraction with CSS selectors
- ✅ **Unified JSON output** with normalized data

### 📊 Signal Generation
- ✅ **Aggregated sentiment scoring** from all sources
- ✅ **BUY/SELL/NEUTRAL** signals with **confidence %**
- ✅ **Technical indicators**: RSI(14), MACD(12,26,9), EMA/SMA
- ✅ **Price averaging** across multiple platforms
- ✅ **Source transparency** (logs which sites were used)

### 🤖 AI Analysis
- ✅ **GenZ-style reasoning** with emojis and slang
- ✅ **Market sentiment analysis** from news + technicals
- ✅ **Entry/SL/TP calculations** based on ATR
- ✅ **Swing vs Scalp modes** with different risk profiles

### 🎨 Frontend
- ✅ **Chat-like interface** (ChatGPT style)
- ✅ **Gradient UI** with purple/pink aesthetics
- ✅ **Signal cards** with copy-to-clipboard
- ✅ **Real-time price display**
- ✅ **AI reasoning section** with personality

## 📦 Installation

### Prerequisites
- **Python 3.13+**
- **Node.js 22+**
- **npm**

### Quick Start

1. **Clone the repository**
   ```bash
   cd c:\Users\Lenovo\lordsfx
   ```

2. **Run the startup script** (Windows PowerShell)
   ```powershell
   .\start-all.ps1
   ```

   This will:
   - Install all Python dependencies
   - Install all Node.js dependencies
   - Install Playwright Chromium browser
   - Start all 3 services (Backend, Scraper, Frontend)

3. **Access the app**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000/docs
   - Scraper Service: http://localhost:8001/health

## 🔧 Manual Setup

### Backend (Python/FastAPI)
```bash
cd server
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Scraper (Node.js/Playwright)
```bash
cd scraper
npm install
npm run install-browsers
npm run dev
```

### Frontend (Next.js)
```bash
cd web
npm install --legacy-peer-deps
npm run dev
```

## 🎯 Usage

### Basic Analysis (Original Endpoint)
```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"pair":"XAUUSD","mode":"swing"}'
```

### Web Scraper Signal (New Enhanced Endpoint)
```bash
curl -X POST http://localhost:8000/api/web-signal \
  -H "Content-Type: application/json" \
  -d '{"pair":"EURUSD","mode":"swing"}'
```

**Response:**
```json
{
  "pair": "EURUSD",
  "signal": "BUY",
  "confidence": 78,
  "price": 1.09234,
  "change_pct": 0.45,
  "indicators": {
    "RSI": 55.3,
    "sentimentScore": 0.67
  },
  "sources": ["Investing.com", "Yahoo Finance", "TradingView"],
  "analysis": "📊 Signal: BUY (78% confidence)...",
  "timestamp": 1699012345678
}
```

### Direct Scraper Service
```bash
curl -X POST http://localhost:8001/api/signal \
  -H "Content-Type: application/json" \
  -d '{"symbol":"GBPUSD"}'
```

## 📁 Project Structure

```
lordsfx/
├── server/               # FastAPI backend
│   ├── app/
│   │   ├── main.py      # Main API + /api/web-signal endpoint
│   │   ├── models.py    # Pydantic models
│   │   ├── indicators.py # EMA, RSI, ATR calculations
│   │   ├── candles.py   # 1-minute candle builder
│   │   └── data_sources.py # ExchangeRate.host poller
│   └── requirements.txt
│
├── scraper/             # Node.js Playwright scraper
│   ├── src/
│   │   ├── index.ts     # Express server (port 8001)
│   │   ├── collector.ts # WebDataCollector class
│   │   ├── signal-generator.ts # Signal aggregation
│   │   └── types.ts     # TypeScript interfaces
│   ├── package.json
│   └── tsconfig.json
│
├── web/                 # Next.js frontend
│   ├── pages/
│   │   └── index.tsx    # Main chat UI
│   ├── components/
│   │   └── AnalysisCard.tsx
│   ├── package.json
│   └── tailwind.config.js
│
├── start-all.ps1        # PowerShell startup script
└── README.md
```

## 🛡️ Rate Limiting & Ethics

The scraper service respects:
- ✅ **robots.txt** files (auto-checked before each request)
- ✅ **1 request per second** per host (Bottleneck enforced)
- ✅ **60-second caching** to minimize redundant requests
- ✅ **Retry backoff** (2s, 4s, 6s) on failures
- ✅ **User-Agent** identification as "LordsFXBot"

## 🧪 Testing

### Test Web Scraper Service
```bash
cd scraper
npm run dev
```
In another terminal:
```bash
curl http://localhost:8001/health
curl -X POST http://localhost:8001/api/signal -H "Content-Type: application/json" -d '{"symbol":"EURUSD"}'
```

### Test Full Integration
1. Start all services: `.\start-all.ps1`
2. Open http://localhost:3000
3. Enter "XAUUSD" and select "Swing"
4. Click "Analyze"
5. Verify you see:
   - Current price from multiple sources
   - AI reasoning with GenZ vibes
   - Signal card with entry/SL/TPs

### Test Individual Services
```bash
# Backend health
curl http://localhost:8000/health

# Scraper health
curl http://localhost:8001/health

# Frontend (open in browser)
http://localhost:3000
```

## 🔍 Data Sources

| Platform | Data Extracted | Status |
|----------|---------------|--------|
| Investing.com | Price, Change%, Sentiment | ✅ Active |
| Yahoo Finance | Price, Change% | ✅ Active |
| TradingView | Price, Change% | ✅ Active |
| FXStreet | Price, Change%, Sentiment | ✅ Active |
| DailyFX | Price, Sentiment | ✅ Active |
| ExchangeRate.host | Real-time forex rates | ✅ API |
| Google News RSS | Headlines for sentiment | ✅ API |

## 📊 Supported Pairs

All major forex pairs:
- **EURUSD**, **GBPUSD**, **USDJPY**, **AUDUSD**, **USDCAD**, **NZDUSD**, **USDCHF**
- **XAUUSD** (Gold), **XAGUSD** (Silver)
- **BTCUSD**, **ETHUSD** (Crypto pairs where supported)

## ⚙️ Configuration

### Scraper Timeout
Edit `scraper/src/signal-generator.ts`:
```typescript
timeout: 30000  // 30 seconds (default)
```

### Cache Duration
Edit `scraper/src/collector.ts`:
```typescript
this.cache = new NodeCache({ stdTTL: 60 }); // 60 seconds
```

### Rate Limit
Edit `scraper/src/collector.ts`:
```typescript
new Bottleneck({
  minTime: 1000,  // 1 request per second
  maxConcurrent: 1
})
```

## 🚨 Troubleshooting

### "Cannot connect to scraper service"
- Ensure scraper is running: `cd scraper && npm run dev`
- Check port 8001 is not blocked
- Verify Chromium is installed: `npm run install-browsers`

### "No data collected for [PAIR]"
- Check internet connection
- Some platforms may block automated requests (use VPN if needed)
- Verify selectors are up-to-date (platforms change their HTML)

### "Port already in use"
- Run: `Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process -Force`
- Or restart `start-all.ps1` (it auto-kills old processes)

## 📝 API Endpoints

### FastAPI Backend (Port 8000)

#### POST /api/analyze
Original analysis endpoint with GenZ reasoning.

**Request:**
```json
{"pair": "XAUUSD", "mode": "swing"}
```

**Response:**
```json
{
  "pair": "XAUUSD",
  "mode": "swing",
  "side": "BUY",
  "entry": 2045.50,
  "sl": 2040.20,
  "tp1": 2048.30,
  "tp2": 2051.10,
  "tp3": 2053.90,
  "confidence": 75.5,
  "price_snapshot": 2045.50,
  "indicators": {...},
  "news_headlines": [...],
  "ai_reasoning": "Yo, let's break down XAUUSD...",
  "market_sentiment": "bullish"
}
```

#### POST /api/web-signal
Enhanced endpoint using web scraper service.

**Request:**
```json
{"pair": "EURUSD", "mode": "swing"}
```

**Response:**
```json
{
  "pair": "EURUSD",
  "signal": "BUY",
  "confidence": 82,
  "price": 1.09234,
  "change_pct": 0.45,
  "indicators": {"RSI": 55.3, "sentimentScore": 0.67},
  "sources": ["Investing.com", "Yahoo Finance"],
  "analysis": "📊 Signal: BUY...",
  "timestamp": 1699012345678
}
```

### Scraper Service (Port 8001)

#### POST /api/signal
Direct web scraper endpoint.

**Request:**
```json
{"symbol": "GBPUSD"}
```

**Response:**
```json
{
  "symbol": "GBPUSD",
  "signal": "SELL",
  "confidence": 68,
  "avgPrice": 1.27456,
  "avgChangePct": -0.23,
  "aggregatedIndicators": {...},
  "sourcesUsed": [...],
  "timestamp": 1699012345678,
  "analysis": "📊 Signal: SELL..."
}
```

## 🎨 Frontend Features

- **Gradient UI**: Purple/pink theme
- **Emojis**: 🔥💯📈📉🤖📊📰
- **Toast Notifications**: Clipboard feedback
- **Responsive Design**: Mobile-friendly
- **Dark mode ready**: Tailwind CSS

## 🔮 Future Enhancements

- [ ] WebSocket real-time updates
- [ ] User authentication & saved pairs
- [ ] Historical backtesting
- [ ] Telegram bot integration
- [ ] More data sources (TradingEconomics, ForexFactory)
- [ ] ML-based signal confidence boosting
- [ ] Multi-timeframe analysis
- [ ] Risk calculator
- [ ] Trade journal

## 📄 License

MIT License - free to use and modify.

## 🙏 Credits

Built with:
- **FastAPI** - Modern Python web framework
- **Playwright** - Browser automation
- **Next.js** - React framework
- **Tailwind CSS** - Utility-first CSS
- **Bottleneck** - Rate limiter
- **Cheerio** - Fast HTML parser
- **BeautifulSoup4** - Python HTML parser

---

**Made with 💜 by LordsFX Team**

For support: Open an issue on GitHub
