from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class Tick(BaseModel):
    pair: str
    price: float
    ts: datetime

class Candle(BaseModel):
    pair: str
    start: datetime
    open: float
    high: float
    low: float
    close: float

class AnalysisRequest(BaseModel):
    pair: str  # e.g., XAUUSD, EURUSD
    mode: str  # 'swing' or 'scalp'
    prompt: Optional[str] = None

class AnalysisResult(BaseModel):
    pair: str
    mode: str
    side: str  # BUY/SELL
    entry: float
    sl: float
    tp1: float
    tp2: float
    tp3: float
    confidence: float
    price_snapshot: float
    indicators: dict
    news_headlines: List[str]
    ai_reasoning: str  # GenZ-style AI explanation
    market_sentiment: str  # bullish/bearish/neutral
    sources_used: Optional[List[str]] = []  # REAL data sources
    generated_at: datetime
