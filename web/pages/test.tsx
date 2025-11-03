import React, { useState } from 'react';

export default function TestScraper() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const testScraper = async () => {
    setLoading(true);
    setResult(null);
    setLogs([]);
    
    try {
      setLogs(prev => [...prev, '🚀 Starting scraper test...']);
      setLogs(prev => [...prev, '📡 Fetching live data from 5 forex platforms...']);
      
      const response = await fetch('http://localhost:8001/api/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: 'EURUSD' })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      setResult(data);
      setLogs(prev => [...prev, `✅ Success! Got data from ${data.sourcesUsed.length} sources`]);
      
    } catch (err) {
      setLogs(prev => [...prev, `❌ Error: ${(err as Error).message}`]);
      setLogs(prev => [...prev, '💡 Make sure scraper is running: cd scraper && npx tsx src/index.ts']);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
          🔬 Scraper Test - Live Data
        </h1>
        <p className="text-gray-600 mb-6">Testing real-time data collection from 5 forex platforms</p>

        <button
          onClick={testScraper}
          disabled={loading}
          className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold disabled:opacity-50 hover:shadow-lg transition mb-6"
        >
          {loading ? '🔄 Fetching Real Data...' : '🚀 Test Live Scraper'}
        </button>

        {logs.length > 0 && (
          <div className="bg-gray-900 text-green-400 p-4 rounded-lg mb-6 font-mono text-sm">
            {logs.map((log, i) => (
              <div key={i} className="mb-1">{log}</div>
            ))}
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <span className={result.signal === 'BUY' ? 'text-green-600' : result.signal === 'SELL' ? 'text-red-600' : 'text-yellow-600'}>
                  {result.signal}
                </span>
                <span className="text-gray-400 text-lg">({result.confidence}% confidence)</span>
              </h2>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Average Price</div>
                  <div className="text-2xl font-bold text-purple-600">${result.avgPrice.toFixed(5)}</div>
                </div>
                <div className="bg-pink-50 p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Change</div>
                  <div className={`text-2xl font-bold ${result.avgChangePct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {result.avgChangePct > 0 ? '+' : ''}{result.avgChangePct.toFixed(2)}%
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg mb-6">
                <div className="text-sm font-semibold text-blue-900 mb-2">📊 Indicators</div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {result.aggregatedIndicators.RSI && (
                    <div>RSI: <strong>{result.aggregatedIndicators.RSI.toFixed(1)}</strong></div>
                  )}
                  <div>Sentiment: <strong>{result.aggregatedIndicators.sentimentScore.toFixed(2)}</strong></div>
                </div>
              </div>

              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-sm font-semibold text-green-900 mb-2">📡 Data Sources ({result.sourcesUsed.length})</div>
                <div className="flex flex-wrap gap-2">
                  {result.sourcesUsed.map((source: string, i: number) => (
                    <span key={i} className="px-3 py-1 bg-green-200 text-green-800 rounded-full text-sm font-medium">
                      ✅ {source}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="font-semibold mb-2">📝 Full Analysis</h3>
              <pre className="text-sm whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">{result.analysis}</pre>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="font-semibold mb-2">🔍 Raw JSON Response</h3>
              <pre className="text-xs bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
