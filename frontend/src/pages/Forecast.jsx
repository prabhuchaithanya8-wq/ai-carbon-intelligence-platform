import { useState } from 'react'
import { TrendingUp, Eraser } from 'lucide-react'
import { Card, StatCard } from '../components/Card.jsx'
import { Button } from '../components/Button.jsx'
import { ErrorMessage, EmptyState } from '../components/Feedback.jsx'
import api, { friendlyError } from '../services/api.js'

/** Standalone history-based forecast page (trend-projection-v1). No manual features. */
export function Forecast() {
  const [days, setDays] = useState(7)
  const [out, setOut] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    setError(''); setOut(null); setLoading(true)
    try {
      const d = Math.max(1, Math.min(30, Number(days) || 7))
      const res = await api.get(`/api/ai/forecast-auto?days=${d}`)
      setOut(res.data)
      try { localStorage.setItem('cip-recs-unlocked', '1') } catch (e) { /* private mode */ }
    } catch (e) { setError(friendlyError(e)) } finally { setLoading(false) }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Forecast</h1>
        <p className="text-sm text-pine-700 dark:text-pine-100">Your logged daily emissions, projected forward — no manual features needed.</p>
      </div>

      <Card hover={false}>
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <TrendingUp size={18} className="text-brand-600" /> Forecast From My History
        </h2>
        <p className="mt-1 text-sm text-pine-700 dark:text-pine-100">Works from even a single logged day — 2+ days fits a trend, 5+ days is most reliable. Horizon 1–30 days.</p>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <div className="w-36">
            <label className="mb-1 block text-xs font-bold text-pine-700 dark:text-pine-100">Horizon (days)</label>
            <input
              type="number" min="1" max="30" value={days} onChange={(e) => setDays(e.target.value)}
              className="w-full rounded-xl border border-pine-200 bg-white px-3 py-2 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5"
            />
          </div>
          <Button onClick={run} loading={loading}>Project forward</Button>
          <Button variant="ghost" onClick={() => { setOut(null); setError('') }}><Eraser size={15} /> Clear</Button>
        </div>
        <div className="mt-3"><ErrorMessage message={error} /></div>

        {!out && !error && (
          <div className="mt-3"><EmptyState icon={TrendingUp} title="No projection yet" hint="Pick a horizon and hit Project forward — your daily forecast will appear here." /></div>
        )}

        {out?.available && (
          <div className="mt-4 fade-in">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="Trend fit (R²)" value={out.r_squared} sub={`${out.history_days} active days used`} icon={TrendingUp} />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {out.results.map((r) => (
                <div key={r.day} className="hover-lift rounded-xl border border-pine-200/70 bg-white p-3 text-center dark:border-white/10 dark:bg-white/5">
                  <p className="text-[11px] font-bold uppercase text-pine-700 dark:text-pine-100">{r.day}</p>
                  <p className="text-xl font-extrabold text-brand-700 dark:text-brand-300">{r.predicted_co2e}</p>
                  <p className="text-[11px] text-pine-700 dark:text-pine-100">kgCO₂e</p>
                </div>
              ))}
            </div>
            <p className="mt-3 rounded-xl border border-brand-200 bg-brand-50/60 px-3.5 py-2.5 text-xs leading-relaxed dark:border-brand-500/25 dark:bg-brand-500/5">
              <span className="font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">Why: </span>{out.explanation}
            </p>
            <p className="mt-2 text-[11px] text-pine-700 dark:text-pine-100">Horizon {out.horizon_days} days · based on history ending {out.last_history_date}</p>
          </div>
        )}
      </Card>
    </div>
  )
}
