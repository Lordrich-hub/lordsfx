import React, { useState } from 'react'
import AnalysisCard from '../components/AnalysisCard'

type AnalysisResult = {
  pair: string
  mode: 'swing' | 'scalp'
  side: 'BUY' | 'SELL'
  entry: number
  sl: number
  tp1: number
  tp2: number
  tp3: number
  confidence: number
  price_snapshot: number
  indicators: Record<string, number>
  news_headlines: string[]
  ai_reasoning: string
  market_sentiment: string
  sources_used?: string[]
}

export default function Home() {
  const [pair, setPair] = useState('XAUUSD')
  const [mode, setMode] = useState<'swing'|'scalp'>('swing')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const doAnalyze = async () => {
    setLoading(true)
    setResult(null)
    try {
      const backend = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
      const r = await fetch(`${backend}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pair, mode }) })
      const j = await r.json()
      setResult(j)
    } catch (e) {
      setToast('Failed to analyze. Is the backend running on :8000? 😭')
      setTimeout(()=> setToast(null), 4000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">LordsFX 🔥</h1>
          <p className="text-sm text-gray-600 mt-2">Your AI forex bestie — type a pair, pick your vibe (swing/scalp), we'll cook up the signal fr fr 💯</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-4 mb-4">
          <div className="flex flex-wrap gap-2 items-center">
            <input value={pair} onChange={(e: any)=> setPair(e.target.value.toUpperCase())} placeholder="e.g., XAUUSD, EURUSD" className="flex-1 border-2 border-purple-200 px-3 py-2 rounded-lg focus:border-purple-500 outline-none" aria-label="Pair" />
            <select value={mode} onChange={(e: any)=> setMode(e.target.value as 'swing'|'scalp')} className="border-2 border-purple-200 px-3 py-2 rounded-lg focus:border-purple-500 outline-none" aria-label="Mode">
              <option value="swing">🌊 Swing</option>
              <option value="scalp">⚡ Scalp</option>
            </select>
            <button disabled={loading} onClick={doAnalyze} className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold disabled:opacity-60 hover:shadow-lg transition">
              {loading ? '🔍 Cooking...' : '🚀 Analyze'}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {result && (
            <>
              <div className="bg-white rounded-lg shadow-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{result.side === 'BUY' ? '📈' : '📉'}</span>
                    <span className="font-bold text-xl">{result.pair}</span>
                    <span className="text-sm px-2 py-1 rounded bg-purple-100 text-purple-700">{result.mode.toUpperCase()}</span>
                  </div>
                  <div className="text-lg font-semibold">{result.side} • {result.confidence}%</div>
                </div>
                <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">
                    Current Price: <strong>${result.price_snapshot}</strong> • Sentiment: <span className={result.market_sentiment === 'bullish' ? 'text-green-600' : result.market_sentiment === 'bearish' ? 'text-red-600' : 'text-gray-600'}>{result.market_sentiment}</span>
                  </div>
                  {result.sources_used && result.sources_used.length > 0 && (
                    <div className="text-xs text-gray-400 mt-1">
                      📡 Live data from: {result.sources_used.join(', ')}
                    </div>
                  )}
                </div>
                <AnalysisCard pair={result.pair} mode={result.mode} side={result.side} entry={result.entry} sl={result.sl} tp1={result.tp1} tp2={result.tp2} tp3={result.tp3} confidence={result.confidence} onCopy={()=> {setToast('Copied to clipboard! 📋'); setTimeout(()=> setToast(null), 2000)}} />
              </div>
              
            </>
          )}
        </div>
      </div>
      {toast && (<div className="fixed right-6 bottom-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-3 rounded-lg shadow-lg">{toast}</div>)}
    </div>
  )
}
