import React from 'react'

type Props = {
  pair: string
  mode: 'swing' | 'scalp'
  side: 'BUY' | 'SELL'
  entry: number
  sl: number
  tp1: number
  tp2: number
  tp3: number
  confidence: number
  onCopy?: () => void
}

export default function AnalysisCard(p: Props) {
  const color = p.side === 'BUY' ? 'bg-green-50 border-green-400' : 'bg-red-50 border-red-400'
  const text = `${p.pair} ${p.mode.toUpperCase()} ${p.side} \nEntry: ${p.entry}\nSL: ${p.sl}\nTP1: ${p.tp1}\nTP2: ${p.tp2}\nTP3: ${p.tp3}`
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(text); if (p.onCopy) p.onCopy(); } catch {}
  }
  return (
    <div className={`border rounded p-4 shadow ${color}`}>
      <div className="flex items-center justify-between">
        <div className="font-bold text-lg">{p.pair} — {p.mode.toUpperCase()}</div>
        <div className="text-sm">{p.side} • {p.confidence}%</div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
        <div>Entry: <strong>{p.entry}</strong></div>
        <div>SL: {p.sl}</div>
        <div>TP1: {p.tp1}</div>
        <div>TP2: {p.tp2}</div>
        <div>TP3: {p.tp3}</div>
      </div>
      <button onClick={handleCopy} className="mt-3 px-3 py-1 bg-indigo-600 text-white rounded">Copy</button>
    </div>
  )
}
