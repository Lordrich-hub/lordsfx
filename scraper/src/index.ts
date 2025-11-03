import express from 'express';
import cors from 'cors';
import { WebDataCollector } from './collector';
import { SignalGenerator } from './signal-generator';

const app = express();
const PORT = process.env.PORT || 8001;

app.use(cors());
app.use(express.json());

let collector: WebDataCollector;
let signalGenerator: SignalGenerator;

// Initialize scraper
async function initialize() {
  console.log('🚀 Initializing LordsFX Scraper Service...\n');
  
  collector = new WebDataCollector();
  await collector.init();
  
  signalGenerator = new SignalGenerator(collector);
  
  console.log('✅ Scraper service ready!\n');
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'lordsfx-scraper', timestamp: Date.now() });
});

// Main signal generation endpoint
app.post('/api/signal', async (req, res) => {
  try {
    const { symbol } = req.body;
    
    if (!symbol) {
      return res.status(400).json({ error: 'Symbol is required' });
    }

    console.log(`\n📥 Signal request received for: ${symbol}`);
    
    const signal = await signalGenerator.generateSignal(symbol);
    
    console.log(`✅ Signal generated successfully for ${symbol}`);
    res.json(signal);
  } catch (error) {
    console.error('❌ Error generating signal:');
    console.error(error);
    console.error('Stack trace:', (error as Error).stack);
    res.status(500).json({ 
      error: 'Failed to generate signal',
      message: (error as Error).message 
    });
  }
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  if (collector) {
    await collector.close();
  }
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  if (collector) {
    await collector.close();
  }
  process.exit(0);
});

// Start server
initialize().then(() => {
  app.listen(PORT, () => {
    console.log(`🌐 Scraper service listening on http://localhost:${PORT}`);
    console.log(`📡 Ready to generate signals!\n`);
    console.log(`Example: POST http://localhost:${PORT}/api/signal`);
    console.log(`         Body: { "symbol": "EURUSD" }\n`);
  });
}).catch(err => {
  console.error('❌ Failed to initialize:', err);
  process.exit(1);
});
