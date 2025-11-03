// Unified data types for multi-source forex data collection

export interface MarketData {
  symbol: string;
  price: number;
  changePct: number;
  indicators: {
    RSI?: number;
    MACD?: {
      value: number;
      signal: number;
      histogram: number;
    };
    MA?: {
      SMA20?: number;
      SMA50?: number;
      SMA200?: number;
      EMA12?: number;
      EMA26?: number;
    };
    Sentiment?: 'bullish' | 'bearish' | 'neutral';
  };
  timestamp: number;
  source: string;
}

export interface AggregatedSignal {
  symbol: string;
  signal: 'BUY' | 'SELL' | 'NEUTRAL';
  confidence: number; // 0-100
  avgPrice: number;
  avgChangePct: number;
  aggregatedIndicators: {
    RSI?: number;
    MACD?: {
      value: number;
      signal: number;
      histogram: number;
    };
    MA?: {
      SMA20?: number;
      SMA50?: number;
      SMA200?: number;
    };
    sentimentScore: number; // -1 (bearish) to +1 (bullish)
  };
  sourcesUsed: string[];
  timestamp: number;
  analysis: string;
}

export interface ScraperConfig {
  url: string;
  name: string;
  selectors: {
    price?: string;
    change?: string;
    rsi?: string;
    macd?: string;
    ma?: string;
    sentiment?: string;
  };
  waitFor?: string;
  timeout?: number;
}
