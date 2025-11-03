import asyncio
import re
from datetime import datetime, timezone
from typing import List, Dict, Optional
from bs4 import BeautifulSoup

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import httpx
import xml.etree.ElementTree as ET

from .models import AnalysisRequest, AnalysisResult, Tick
from .candles import CandleBuilder
from .data_sources import DataSourceManager
from .indicators import ema, rsi, atr

app = FastAPI(title="LordsFX API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

builder = CandleBuilder()

def on_tick(t: Tick):
    builder.add_tick(t)

src = DataSourceManager(on_tick)

@app.on_event("startup")
async def startup():
    asyncio.create_task(src.start())
    async def roller():
        while True:
            builder.roll_minute(datetime.now(timezone.utc))
            await asyncio.sleep(1)
    asyncio.create_task(roller())

@app.on_event("shutdown")
async def shutdown():
    await src.stop()

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.post("/api/web-signal")
async def web_signal(req: AnalysisRequest):
    """
    Enhanced signal generation using the Node.js web scraper service.
    Collects data from multiple platforms and returns aggregated signal.
    """
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            # Call the Node.js scraper service
            scraper_url = "http://localhost:8001/api/signal"
            response = await client.post(
                scraper_url,
                json={"symbol": req.pair.upper()}
            )
            
            if response.status_code != 200:
                return JSONResponse(
                    status_code=503,
                    content={
                        "error": "Scraper service unavailable",
                        "message": "Make sure the scraper service is running on port 8001"
                    }
                )
            
            signal_data = response.json()
            
            # Transform the web scraper response into our format
            return JSONResponse(content={
                "pair": signal_data["symbol"],
                "signal": signal_data["signal"],
                "confidence": signal_data["confidence"],
                "price": signal_data["avgPrice"],
                "change_pct": signal_data["avgChangePct"],
                "indicators": signal_data["aggregatedIndicators"],
                "sources": signal_data["sourcesUsed"],
                "analysis": signal_data["analysis"],
                "timestamp": signal_data["timestamp"]
            })
    except httpx.ConnectError:
        return JSONResponse(
            status_code=503,
            content={
                "error": "Cannot connect to scraper service",
                "message": "Start the scraper service with: cd scraper && npm run dev"
            }
        )
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": "Internal error", "message": str(e)}
        )

async def fetch_latest_price(pair: str) -> tuple[float, list[str]]:
    """Fetch REAL live price from the web scraper service - NO FALLBACKS.
    Returns: (price, list of sources used)
    """
    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            # Use the scraper service for REAL data
            scraper_url = "http://localhost:8001/api/signal"
            response = await client.post(
                scraper_url,
                json={"symbol": pair.upper()}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("avgPrice") and data["avgPrice"] > 0:
                    sources = data.get("sourcesUsed", [])
                    print(f"✅ Got REAL price from scraper: ${data['avgPrice']} (sources: {', '.join(sources)})")
                    return (float(data["avgPrice"]), sources)
        
        # If scraper fails, raise error - NO DEMO DATA
        raise Exception(f"Scraper service failed to get real price for {pair}. Make sure it's running on port 8001")
        
    except Exception as e:
        print(f"❌ Error fetching real price: {e}")
        raise Exception(f"Cannot get real live data for {pair}. Scraper service must be running on port 8001")

async def fetch_news_headlines(query: str, max_items: int = 5) -> List[str]:
    """Fetch headlines from Google News RSS."""
    q = query.replace(" ", "+")
    url = f"https://news.google.com/rss/search?q={q}+forex&hl=en-US&gl=US&ceid=US:en"
    async with httpx.AsyncClient(timeout=10.0) as client:
        titles: List[str] = []
        try:
            r = await client.get(url)
            root = ET.fromstring(r.text)
            for item in root.iterfind('.//item'):
                title_el = item.find('title')
                if title_el is not None and title_el.text:
                    titles.append(title_el.text)
                if len(titles) >= max_items:
                    break
        except Exception:
            pass
        return titles

async def scrape_investing_sentiment(pair: str) -> Dict[str, any]:
    """Scrape Investing.com for technical summary and sentiment."""
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            headers = {"User-Agent": "Mozilla/5.0"}
            url = f"https://www.investing.com/search/?q={pair}"
            r = await client.get(url, headers=headers, follow_redirects=True)
            soup = BeautifulSoup(r.text, 'html.parser')
            # Look for sentiment keywords
            text = r.text.lower()
            bullish_count = text.count('bullish') + text.count('buy') + text.count('strong buy')
            bearish_count = text.count('bearish') + text.count('sell') + text.count('strong sell')
            
            sentiment = "neutral"
            if bullish_count > bearish_count + 2:
                sentiment = "bullish"
            elif bearish_count > bullish_count + 2:
                sentiment = "bearish"
            
            return {"sentiment": sentiment, "bullish_signals": bullish_count, "bearish_signals": bearish_count}
    except Exception:
        return {"sentiment": "neutral", "bullish_signals": 0, "bearish_signals": 0}

def generate_genz_reasoning(pair: str, mode: str, side: str, confidence: float, 
                            indicators: dict, news: List[str], sentiment_data: dict) -> str:
    """Generate a GenZ-style AI explanation."""
    vibe_intro = [
        f"Yo, let's break down {pair} real quick 👀",
        f"Aight so {pair} looking kinda interesting rn ngl 🔥",
        f"Bet, here's what's poppin with {pair} fr fr 💯",
        f"Okay so {pair} is giving major signals rn no cap 📈",
    ]
    
    trend_desc = ""
    if indicators.get("ema14", 0) > indicators.get("ema50", 0):
        trend_desc = "EMA14 is vibing above EMA50 = bullish energy ✨"
    else:
        trend_desc = "EMA14 chillin below EMA50 = bearish vibes incoming 📉"
    
    rsi_vibe = ""
    r = indicators.get("rsi14", 50)
    if r > 70:
        rsi_vibe = "RSI at {:.1f} tho? Kinda overbought, might dump soon 🚨".format(r)
    elif r < 30:
        rsi_vibe = "RSI at {:.1f}, oversold szn = potential bounce incoming 🚀".format(r)
    else:
        rsi_vibe = f"RSI chillin at {r:.1f}, mid range = room to move 👌"
    
    sentiment_txt = ""
    sent = sentiment_data.get("sentiment", "neutral")
    if sent == "bullish":
        sentiment_txt = "Market sentiment looking mad bullish rn, everyone's buying the dip 📊💚"
    elif sent == "bearish":
        sentiment_txt = "Sentiment kinda bearish ngl, ppl are sus about going long 😬"
    else:
        sentiment_txt = "Sentiment is neutral, market's indecisive rn 🤷‍♂️"
    
    news_vibe = ""
    if news:
        news_vibe = f"Latest tea: '{news[0][:60]}...' — stay updated fr 📰"
    else:
        news_vibe = "No major news rn, technicals doing the heavy lifting 🔧"
    
    mode_strat = ""
    if mode == "scalp":
        mode_strat = "Going for that quick scalp energy ⚡ tight stops, fast profits"
    else:
        mode_strat = "Swing trade mode activated 🌊 holding for the bigger bag"
    
    confidence_vibe = ""
    if confidence >= 80:
        confidence_vibe = f"{confidence}% confidence? We locked in fr 🔒💎"
    elif confidence >= 60:
        confidence_vibe = f"{confidence}% confidence, decent setup but stay cautious ⚠️"
    else:
        confidence_vibe = f"{confidence}% confidence, kinda mid ngl, risk it for the biscuit? 🍪"
    
    rec = f"{side} signal incoming 🎯"
    
    import random
    intro = random.choice(vibe_intro)
    
    reasoning = f"{intro}\n\n{trend_desc}\n{rsi_vibe}\n\n{sentiment_txt}\n{news_vibe}\n\n{mode_strat}\n{rec}\n\n{confidence_vibe}"
    
    return reasoning

@app.post("/api/analyze", response_model=AnalysisResult)
async def analyze(req: AnalysisRequest):
    pair = req.pair.upper()
    mode = req.mode.lower()
    assert mode in ("swing", "scalp"), "mode must be 'swing' or 'scalp'"

    # Fetch REAL live data and signal from scraper service
    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            scraper_url = "http://localhost:8001/api/signal"
            response = await client.post(
                scraper_url,
                json={"symbol": pair}
            )
            
            if response.status_code != 200:
                raise Exception("Scraper service unavailable")
            
            scraper_data = response.json()
            
            # Extract REAL scraped data
            price = float(scraper_data["avgPrice"])
            sources_used = scraper_data.get("sourcesUsed", [])
            signal = scraper_data["signal"]  # BUY/SELL/NEUTRAL
            confidence = scraper_data["confidence"]
            change_pct = scraper_data.get("avgChangePct", 0)
            sentiment_score = scraper_data["aggregatedIndicators"].get("sentimentScore", 0)
            
            print(f"✅ Real price: ${price} | Signal: {signal} | Confidence: {confidence}% | Sources: {', '.join(sources_used)}")
            
            # Use scraper's signal for side determination
            if signal == "NEUTRAL":
                side = "BUY" if change_pct >= 0 else "SELL"
            else:
                side = signal
            
            # Calculate dynamic spread based on mode and actual price
            if mode == "scalp":
                # Scalp: tighter stops, smaller targets
                spread_multiplier = 0.0015  # 0.15% of price
                tp_multipliers = [1.0, 1.8, 2.5]  # Smaller targets
            else:  # swing
                # Swing: wider stops, bigger targets  
                spread_multiplier = 0.003  # 0.3% of price
                tp_multipliers = [1.5, 3.0, 5.0]  # Bigger targets
            
            base_spread = price * spread_multiplier
            
            # Calculate different entry/SL/TP based on direction
            if side == "BUY":
                # BUY: enter at current price, SL below, TPs above
                entry = price
                sl = price - (base_spread * 1.5)  # SL 1.5x spread below entry
                tp1 = price + (base_spread * tp_multipliers[0])
                tp2 = price + (base_spread * tp_multipliers[1])
                tp3 = price + (base_spread * tp_multipliers[2])
            else:  # SELL
                # SELL: enter at current price, SL above, TPs below
                entry = price
                sl = price + (base_spread * 1.5)  # SL 1.5x spread above entry
                tp1 = price - (base_spread * tp_multipliers[0])
                tp2 = price - (base_spread * tp_multipliers[1])
                tp3 = price - (base_spread * tp_multipliers[2])
            
            # Market sentiment from sentiment score
            if sentiment_score > 0.3:
                market_sentiment = "bullish"
            elif sentiment_score < -0.3:
                market_sentiment = "bearish"
            else:
                market_sentiment = "neutral"
            
            return AnalysisResult(
                pair=pair,
                mode=mode,
                side=side,
                entry=round(entry, 5),
                sl=round(sl, 5),
                tp1=round(tp1, 5),
                tp2=round(tp2, 5),
                tp3=round(tp3, 5),
                confidence=round(confidence, 1),
                price_snapshot=round(price, 5),
                indicators={},  # Empty - not needed in UI anymore
                news_headlines=[],  # Empty - removed from UI
                ai_reasoning="",  # Empty - GenZ mode removed
                market_sentiment=market_sentiment,
                sources_used=sources_used,
                generated_at=datetime.now(timezone.utc),
            )
            
    except Exception as e:
        print(f"❌ Error getting signal: {e}")
        raise Exception(f"Failed to analyze {pair}. Make sure scraper service is running on port 8001.")
