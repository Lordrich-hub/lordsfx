import { WebDataCollector } from './collector';
import { MarketData, AggregatedSignal, ScraperConfig } from './types';

export class SignalGenerator {
  private collector: WebDataCollector;
  private scraperConfigs: Map<string, ScraperConfig[]>;

  constructor(collector: WebDataCollector) {
    this.collector = collector;
    this.scraperConfigs = new Map();
    this.initConfigs();
  }

  private initConfigs() {
    // Investing.com for FOREX pairs
    this.scraperConfigs.set('investing_forex', [
      {
        url: 'https://www.investing.com/currencies/{symbol}',
        name: 'Investing.com',
        selectors: {
          price: 'div[data-test="instrument-price-last"], span.text-2xl, [class*="instrument-price_last"]',
          change: 'span[data-test="instrument-price-change-percent"], [class*="instrument-price_change-percent"]',
        },
        waitFor: 'body',
        timeout: 30000
      }
    ]);

    // Investing.com for GOLD
    this.scraperConfigs.set('investing_gold', [
      {
        url: 'https://www.investing.com/commodities/gold',
        name: 'Investing.com',
        selectors: {
          price: 'div[data-test="instrument-price-last"], span.text-2xl, [class*="instrument-price_last"]',
          change: 'span[data-test="instrument-price-change-percent"], [class*="instrument-price_change-percent"]',
        },
        waitFor: 'body',
        timeout: 30000
      }
    ]);

    // TradingView for FOREX
    this.scraperConfigs.set('tradingview_forex', [
      {
        url: 'https://www.tradingview.com/symbols/{symbol}/',
        name: 'TradingView',
        selectors: {
          price: 'span[class*="last-JWoJqCpY"]',
          change: 'span[class*="change-JWoJqCpY"]',
        },
        waitFor: 'body',
        timeout: 30000
      }
    ]);

    // TradingView for GOLD
    this.scraperConfigs.set('tradingview_gold', [
      {
        url: 'https://www.tradingview.com/symbols/XAUUSD/',
        name: 'TradingView',
        selectors: {
          price: 'span[class*="last-JWoJqCpY"]',
          change: 'span[class*="change-JWoJqCpY"]',
        },
        waitFor: 'body',
        timeout: 30000
      }
    ]);

    // Forex.com - Has rates for major pairs
    this.scraperConfigs.set('forexcom', [
      {
        url: 'https://www.forex.com/en-us/trading/forex/',
        name: 'Forex.com',
        selectors: {
          price: 'span.rate-value, td.bid, span.price',
        },
        waitFor: 'body',
        timeout: 30000
      }
    ]);
  }

  private formatSymbolForSource(symbol: string, source: string): string {
    // Normalize symbol format for different platforms
    symbol = symbol.toUpperCase().replace('/', '');
    
    switch (source) {
      case 'investing_forex':
        // EURUSD -> eur-usd
        const base1 = symbol.slice(0, 3).toLowerCase();
        const quote1 = symbol.slice(3, 6).toLowerCase();
        return `${base1}-${quote1}`;
      
      case 'tradingview_forex':
        // EURUSD -> EURUSD
        return symbol;
      
      default:
        return symbol;
    }
  }

  async collectFromAllSources(symbol: string): Promise<MarketData[]> {
    const results: MarketData[] = [];
    const promises: Promise<void>[] = [];
    
    // Determine if this is a gold/commodity symbol
    const isGold = symbol.toUpperCase().includes('XAU') || symbol.toUpperCase().includes('GOLD');

    for (const [source, configs] of this.scraperConfigs) {
      // Skip forex-specific sources for gold, and gold-specific for forex
      if (isGold && source.includes('forex')) continue;
      if (!isGold && source.includes('gold')) continue;
      // Skip Forex.com for now (complex table structure)
      if (source === 'forexcom') continue;
      // Skip TradingView for gold (getting wrong selector)
      if (isGold && source === 'tradingview_gold') continue;

      for (const config of configs) {
        promises.push(
          (async () => {
            try {
              const formattedSymbol = this.formatSymbolForSource(symbol, source);
              let url = config.url.replace(/{symbol}/g, formattedSymbol);
              
              const html = await this.collector.fetchPage(url, config);
              
              if (html) {
                const data = this.collector.extractData(html, config, symbol);
                if (data && data.price > 0) {
                  // Sanity check: For EURUSD, price should be between 0.8 and 1.5
                  // For XAUUSD (gold), price should be between 1500 and 3000
                  let isValid = true;
                  if (symbol.toUpperCase() === 'EURUSD' && (data.price < 0.8 || data.price > 1.5)) {
                    console.log(`⚠️ ${config.name}: Price $${data.price} out of range for EURUSD, skipping`);
                    isValid = false;
                  }
                  if (symbol.toUpperCase().includes('XAU') && (data.price < 1500 || data.price > 5000)) {
                    console.log(`⚠️  ${config.name}: Price $${data.price} out of range for Gold, skipping`);
                    isValid = false;
                  }
                  
                  if (isValid) {
                    results.push(data);
                    console.log(`✅ ${config.name}: $${data.price} (${data.changePct > 0 ? '+' : ''}${data.changePct.toFixed(2)}%)`);
                  }
                }
              }
            } catch (err) {
              console.error(`❌ ${config.name} error:`, (err as Error).message);
            }
          })()
        );
      }
    }

    await Promise.all(promises);
    return results;
  }

  private aggregateData(dataPoints: MarketData[]): AggregatedSignal {
    if (dataPoints.length === 0) {
      throw new Error('No data points to aggregate');
    }

    const symbol = dataPoints[0].symbol;
    const sourcesUsed = dataPoints.map(d => d.source);
    
    // Calculate averages
    const avgPrice = dataPoints.reduce((sum, d) => sum + d.price, 0) / dataPoints.length;
    const avgChangePct = dataPoints.reduce((sum, d) => sum + d.changePct, 0) / dataPoints.length;
    
    // Aggregate RSI
    const rsiValues = dataPoints
      .map(d => d.indicators.RSI)
      .filter(v => v !== undefined) as number[];
    const avgRSI = rsiValues.length > 0
      ? rsiValues.reduce((sum, v) => sum + v, 0) / rsiValues.length
      : undefined;

    // Calculate sentiment score
    let sentimentScore = 0;
    let sentimentCount = 0;
    
    for (const data of dataPoints) {
      if (data.indicators.Sentiment) {
        sentimentCount++;
        if (data.indicators.Sentiment === 'bullish') sentimentScore += 1;
        else if (data.indicators.Sentiment === 'bearish') sentimentScore -= 1;
      }
    }
    
    const normalizedSentiment = sentimentCount > 0 ? sentimentScore / sentimentCount : 0;

    // Generate signal
    let signal: 'BUY' | 'SELL' | 'NEUTRAL' = 'NEUTRAL';
    let confidence = 50;

    // Signal logic based on multiple factors
    let bullishSignals = 0;
    let bearishSignals = 0;
    let totalSignals = 0;

    // Factor 1: Price change
    if (avgChangePct > 0.5) bullishSignals++;
    else if (avgChangePct < -0.5) bearishSignals++;
    totalSignals++;

    // Factor 2: RSI
    if (avgRSI !== undefined) {
      if (avgRSI < 30) bullishSignals++; // Oversold = buy opportunity
      else if (avgRSI > 70) bearishSignals++; // Overbought = sell opportunity
      else if (avgRSI > 50) bullishSignals += 0.5;
      else if (avgRSI < 50) bearishSignals += 0.5;
      totalSignals++;
    }

    // Factor 3: Sentiment
    if (normalizedSentiment > 0.3) bullishSignals++;
    else if (normalizedSentiment < -0.3) bearishSignals++;
    totalSignals++;

    // Determine signal
    if (bullishSignals > bearishSignals) {
      signal = 'BUY';
      confidence = Math.min(95, 50 + (bullishSignals / totalSignals) * 45);
    } else if (bearishSignals > bullishSignals) {
      signal = 'SELL';
      confidence = Math.min(95, 50 + (bearishSignals / totalSignals) * 45);
    } else {
      signal = 'NEUTRAL';
      confidence = 50;
    }

    // Generate analysis text
    const analysis = this.generateAnalysis(signal, confidence, avgPrice, avgChangePct, avgRSI, normalizedSentiment, sourcesUsed);

    return {
      symbol,
      signal,
      confidence: Math.round(confidence),
      avgPrice,
      avgChangePct,
      aggregatedIndicators: {
        RSI: avgRSI,
        sentimentScore: normalizedSentiment
      },
      sourcesUsed,
      timestamp: Date.now(),
      analysis
    };
  }

  private generateAnalysis(
    signal: string,
    confidence: number,
    price: number,
    changePct: number,
    rsi: number | undefined,
    sentiment: number,
    sources: string[]
  ): string {
    let analysis = `📊 Signal: ${signal} (${confidence}% confidence)\n\n`;
    analysis += `💰 Average Price: ${price.toFixed(5)}\n`;
    analysis += `📈 Change: ${changePct > 0 ? '+' : ''}${changePct.toFixed(2)}%\n\n`;
    
    if (rsi !== undefined) {
      analysis += `🎯 RSI(14): ${rsi.toFixed(1)} - `;
      if (rsi < 30) analysis += 'Oversold (potential buy)\n';
      else if (rsi > 70) analysis += 'Overbought (potential sell)\n';
      else analysis += 'Neutral zone\n';
    }
    
    analysis += `🧠 Market Sentiment: `;
    if (sentiment > 0.3) analysis += 'Bullish 🐂\n';
    else if (sentiment < -0.3) analysis += 'Bearish 🐻\n';
    else analysis += 'Neutral ⚖️\n';
    
    analysis += `\n📡 Data from ${sources.length} source(s): ${sources.join(', ')}`;
    
    return analysis;
  }

  async generateSignal(symbol: string): Promise<AggregatedSignal> {
    console.log(`\n🔍 Generating signal for ${symbol}...`);
    console.log(`⏰ Started at ${new Date().toISOString()}\n`);

    const dataPoints = await this.collectFromAllSources(symbol);
    
    if (dataPoints.length === 0) {
      throw new Error(`No data collected for ${symbol}. All sources failed or returned invalid data.`);
    }

    console.log(`\n✅ Collected ${dataPoints.length} data point(s) from:`);
    dataPoints.forEach(d => {
      console.log(`   • ${d.source}: $${d.price.toFixed(5)} (${d.changePct > 0 ? '+' : ''}${d.changePct.toFixed(2)}%)`);
    });

    const signal = this.aggregateData(dataPoints);
    
    console.log(`\n🎯 Final Signal: ${signal.signal} (${signal.confidence}% confidence)`);
    console.log(`📊 Average Price: $${signal.avgPrice.toFixed(5)}`);
    console.log(`⏱️  Completed at ${new Date().toISOString()}\n`);

    return signal;
  }
}
