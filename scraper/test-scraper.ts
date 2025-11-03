import { WebDataCollector } from './src/collector';
import { SignalGenerator } from './src/signal-generator';

async function test() {
  try {
    console.log('Initializing...');
    const collector = new WebDataCollector();
    await collector.init();
    
    console.log('Creating signal generator...');
    const generator = new SignalGenerator(collector);
    
    console.log('Testing EURUSD...');
    const eurusdSignal = await generator.generateSignal('EURUSD');
    console.log('\nEURUSD Result:', JSON.stringify(eurusdSignal, null, 2));
    
    console.log('\n\nTesting XAUUSD...');
    const goldSignal = await generator.generateSignal('XAUUSD');
    console.log('\nXAUUSD Result:', JSON.stringify(goldSignal, null, 2));
    
    await collector.close();
  } catch (error) {
    console.error('ERROR:', error);
    process.exit(1);
  }
}

test();
