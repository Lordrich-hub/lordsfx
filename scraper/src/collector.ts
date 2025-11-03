import { chromium, Browser, Page } from 'playwright';
import Bottleneck from 'bottleneck';
import NodeCache from 'node-cache';
import robotsParser from 'robots-parser';
import * as cheerio from 'cheerio';
import { MarketData, ScraperConfig } from './types';

export class WebDataCollector {
  private browser: Browser | null = null;
  private cache: NodeCache;
  private limiters: Map<string, Bottleneck>;
  private robotsCache: Map<string, any>;

  constructor() {
    // Cache HTML for 60 seconds
    this.cache = new NodeCache({ stdTTL: 60, checkperiod: 10 });
    this.limiters = new Map();
    this.robotsCache = new Map();
  }

  async init() {
    console.log('🚀 Initializing Playwright browser...');
    this.browser = await chromium.launch({ headless: true });
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  private getLimiter(host: string): Bottleneck {
    if (!this.limiters.has(host)) {
      // Max 1 request per second per host
      this.limiters.set(host, new Bottleneck({
        minTime: 1000,
        maxConcurrent: 1
      }));
    }
    return this.limiters.get(host)!;
  }

  private async checkRobotsTxt(url: string): Promise<boolean> {
    try {
      const urlObj = new URL(url);
      const robotsUrl = `${urlObj.protocol}//${urlObj.host}/robots.txt`;
      
      if (this.robotsCache.has(robotsUrl)) {
        const robots = this.robotsCache.get(robotsUrl);
        return robots.isAllowed(url, 'LordsFXBot') !== false;
      }

      const response = await fetch(robotsUrl);
      const robotsTxt = response.ok ? await response.text() : '';
      const robots = robotsParser(robotsUrl, robotsTxt);
      this.robotsCache.set(robotsUrl, robots);

      return robots.isAllowed(url, 'LordsFXBot') !== false;
    } catch (err) {
      console.warn(`⚠️  Could not check robots.txt for ${url}, proceeding cautiously`);
      return true; // Proceed if robots.txt unavailable
    }
  }

  async fetchPage(url: string, config: ScraperConfig, retries = 3): Promise<string | null> {
    const cacheKey = `html:${url}`;
    const cached = this.cache.get<string>(cacheKey);
    if (cached) {
      console.log(`📦 Cache hit for ${config.name}`);
      return cached;
    }

    // Check robots.txt
    const allowed = await this.checkRobotsTxt(url);
    if (!allowed) {
      console.warn(`🚫 Blocked by robots.txt: ${url}`);
      return null;
    }

    const urlObj = new URL(url);
    const limiter = this.getLimiter(urlObj.host);

    return limiter.schedule(async () => {
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          if (!this.browser) {
            throw new Error('Browser not initialized');
          }

          console.log(`🌐 Fetching ${config.name} (attempt ${attempt}/${retries})...`);
          const page = await this.browser.newPage();
          
          await page.goto(url, { 
            waitUntil: 'domcontentloaded',
            timeout: config.timeout || 30000 
          });

          // Wait for specific element if configured
          if (config.waitFor) {
            await page.waitForSelector(config.waitFor, { timeout: 10000 }).catch(() => {
              console.warn(`⚠️  Selector ${config.waitFor} not found on ${config.name}`);
            });
          }

          const html = await page.content();
          await page.close();

          this.cache.set(cacheKey, html);
          console.log(`✅ Successfully fetched ${config.name}`);
          return html;
        } catch (err) {
          console.error(`❌ Attempt ${attempt} failed for ${config.name}:`, (err as Error).message);
          if (attempt === retries) {
            return null;
          }
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
        }
      }
      return null;
    });
  }

  extractData(html: string, config: ScraperConfig, symbol: string): MarketData | null {
    try {
      const $ = cheerio.load(html);
      
      let price = 0;
      let changePct = 0;
      let rsi: number | undefined;
      let sentiment: 'bullish' | 'bearish' | 'neutral' | undefined;

      // Extract price - try multiple selectors
      if (config.selectors.price) {
        const selectors = config.selectors.price.split(',').map(s => s.trim());
        for (const selector of selectors) {
          const priceText = $(selector).first().text().trim();
          if (priceText) {
            const parsed = this.parseNumber(priceText);
            if (parsed > 0) {
              price = parsed;
              console.log(`   💰 ${config.name} price: ${priceText} → $${price}`);
              break;
            }
          }
        }
        
        // Fallback: search entire HTML for price patterns
        if (price === 0) {
          const priceMatch = html.match(/\b\d{1,2}\.\d{4,6}\b/);
          if (priceMatch) {
            price = parseFloat(priceMatch[0]);
            console.log(`   💰 ${config.name} regex price: $${price}`);
          }
        }
      }

      // Extract change percentage - try multiple selectors
      if (config.selectors.change) {
        const selectors = config.selectors.change.split(',').map(s => s.trim());
        for (const selector of selectors) {
          const changeText = $(selector).first().text().trim();
          if (changeText) {
            const parsed = this.parseNumber(changeText);
            if (parsed !== 0) {
              changePct = parsed;
              break;
            }
          }
        }
      }

      // Extract RSI
      if (config.selectors.rsi) {
        const rsiText = $(config.selectors.rsi).first().text().trim();
        const rsiNum = this.parseNumber(rsiText);
        if (rsiNum > 0 && rsiNum <= 100) rsi = rsiNum;
      }

      // Extract sentiment from text
      if (config.selectors.sentiment) {
        const sentimentText = $(config.selectors.sentiment).text().toLowerCase();
        const bullCount = (sentimentText.match(/bullish|buy|strong buy/g) || []).length;
        const bearCount = (sentimentText.match(/bearish|sell|strong sell/g) || []).length;
        
        if (bullCount > bearCount) {
          sentiment = 'bullish';
        } else if (bearCount > bullCount) {
          sentiment = 'bearish';
        } else {
          sentiment = 'neutral';
        }
      }

      if (price === 0) {
        console.warn(`⚠️  No valid price found for ${config.name}`);
        return null;
      }

      return {
        symbol,
        price,
        changePct,
        indicators: {
          RSI: rsi,
          Sentiment: sentiment
        },
        timestamp: Date.now(),
        source: config.name
      };
    } catch (err) {
      console.error(`❌ Error extracting data from ${config.name}:`, (err as Error).message);
      return null;
    }
  }

  private parseNumber(text: string): number {
    // Remove common non-numeric characters except decimal point, minus, and comma
    let cleaned = text.replace(/[^\d.,-]/g, '');
    
    // Handle European format (1.234,56 -> 1234.56)
    if (cleaned.includes(',') && cleaned.includes('.')) {
      if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
        // European format: 1.234,56
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        // US format: 1,234.56
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (cleaned.includes(',')) {
      // Could be decimal or thousands separator
      const parts = cleaned.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        // Likely decimal: 1,50 -> 1.50
        cleaned = cleaned.replace(',', '.');
      } else {
        // Likely thousands: 1,234 -> 1234
        cleaned = cleaned.replace(/,/g, '');
      }
    }
    
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }
}
