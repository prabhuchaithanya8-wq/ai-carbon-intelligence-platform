import { useEffect, useState } from 'react'
import { Card } from '../components/Card.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'
import { AlertTriangle, CheckCircle2, Sparkles, Lightbulb, Eraser, Lock, History } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip, ResponsiveContainer, Cell } from 'recharts'
import { Button } from '../components/Button.jsx'
import api, { friendlyError } from '../services/api.js'

function FeatureGrid({ names, values, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {names.map((n, i) => (
        <div key={n}>
          <label className="mb-1 block truncate text-[11px] font-semibold text-pine-700 dark:text-pine-100" title={n}>{n}</label>
          <input
            type="number"
            step="any"
            value={values[i]}
            onChange={(e) => onChange(i, e.target.value)}
            className="w-full rounded-lg border border-pine-200 bg-white px-2.5 py-1.5 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5"
          />
        </div>
      ))}
    </div>
  )
}

const severityStyle = {
  high: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  low: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
}

/** Horizontal driver graph: per-feature model-measured contributions. */
function DriverChart({ items, pos = '#dc2626', neg = '#16a34a', unit = '' }) {
  const data = (items || []).slice(0, 8)
  if (!data.length) return null
  const maxAbs = Math.max(0.0001, ...data.map((d) => Math.abs(d.contribution)))
  return (
    <div className="mt-2 rounded-xl bg-white/70 p-2 text-pine-600 dark:bg-black/25 dark:text-white">
      <p className="px-1 pb-1 text-[11px] font-extrabold uppercase tracking-wide opacity-80">Feature drivers · model-measured</p>
      <ResponsiveContainer width="100%" height={Math.max(150, data.length * 28)}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 8 }}>
          <XAxis type="number" hide domain={[-maxAbs, maxAbs]} />
          <YAxis type="category" dataKey="feature" width={132} tick={{ fill: 'currentColor', fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
          <RTooltip formatter={(v) => [`${v}${unit}`, 'Contribution']} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
          <Bar dataKey="contribution" radius={[0, 6, 6, 0]} barSize={14}>
            {data.map((d, i) => <Cell key={i} fill={d.contribution >= 0 ? pos : neg} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function AIInsights() {
  const [models, setModels] = useState(null)
  const [aVals, setAVals] = useState([])
  const [fVals, setFVals] = useState([])
  const [aOut, setAOut] = useState(null)
  const [fOut, setFOut] = useState(null)
  const [aLoading, setALoading] = useState(false)
  const [fLoading, setFLoading] = useState(false)
  const [aError, setAError] = useState('')
  const [fError, setFError] = useState('')
  const [factorVal, setFactorVal] = useState('0.82')
  const [loadError, setLoadError] = useState('')
  const [recs, setRecs] = useState([])
  const [recsUnlocked, setRecsUnlocked] = useState(false)
  const [histA, setHistA] = useState([])
  const [histF, setHistF] = useState([])

  const loadHist = () => {
    api.get('/api/ai/history?kind=anomaly&limit=5').then((r) => setHistA(r.data)).catch(() => {})
    api.get('/api/ai/history?kind=forecast&limit=5').then((r) => setHistF(r.data)).catch(() => {})
  }

  useEffect(() => {
    api.get('/api/ai/models')
      .then((r) => {
        setModels(r.data)
        setAVals(r.data.anomaly.sample.map(String))
        setFVals(r.data.forecast.sample.map(String))
      })
      .catch((e) => setLoadError(friendlyError(e)))
    loadHist()
    api.get('/api/emission-factors')
      .then((r) => {
        const el = (r.data || []).find((f) => f.category === 'Electricity')
        if (el) setFactorVal(String(el.factor_value))
      })
      .catch(() => {})
    try {
      if (localStorage.getItem('cip-recs-unlocked')) {
        api.get('/api/recommendations').then((r) => { setRecs(r.data.recommendations || []); setRecsUnlocked(true) }).catch(() => {})
      }
    } catch (e) { /* private mode */ }
  }, [])

  // Recommendations unlock only AFTER a prediction runs (here or on the Forecast page).
  const unlockRecs = () => {
    setRecsUnlocked(true)
    try { localStorage.setItem('cip-recs-unlocked', '1') } catch (e) { /* private mode */ }
    api.get('/api/recommendations').then((r) => setRecs(r.data.recommendations || [])).catch(() => {})
  }

  const setAt = (setter) => (i, v) => setter((arr) => arr.map((x, j) => (j === i ? v : x)))

  const runAnomaly = async () => {
    setAError(''); setAOut(null); setALoading(true)
    try {
      const res = await api.post('/api/ai/anomaly', { features: [aVals.map(Number)] })
      setAOut(res.data)
      unlockRecs()
      loadHist()
    } catch (e) { setAError(friendlyError(e)) } finally { setALoading(false) }
  }

  const runForecast = async () => {
    setFError(''); setFOut(null); setFLoading(true)
    try {
      const res = await api.post('/api/ai/forecast', { features: [fVals.map(Number)], factor_value: Number(factorVal) || 0.82 })
      setFOut(res.data)
      unlockRecs()
      loadHist()
    } catch (e) { setFError(friendlyError(e)) } finally { setFLoading(false) }
  }

  if (loadError) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">AI Insights</h1></div>
        <Card hover={false}><ErrorMessage message={loadError} /></Card>
      </div>
    )
  }
  if (!models) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">AI Insights</h1><p className="text-sm text-pine-700 dark:text-pine-100">Loading trained models…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Fetching model info…</p></Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">AI Insights</h1><p className="text-sm text-pine-700 dark:text-pine-100">Live inference on your trained models — no retraining, served via clean APIs.</p></div>

      {/* Anomaly */}
      <Card hover={false}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><AlertTriangle size={18} className="text-brand-600" /> Anomaly Detection <span className="text-xs font-semibold text-pine-600 dark:text-pine-100">· {models.anomaly.model_type} · {models.anomaly.n_features} features</span></h2>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${models.anomaly.available ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'bg-red-100 text-red-700'}`}>
            {models.anomaly.available ? 'Model loaded' : 'Model missing'}
          </span>
        </div>
        <div className="mt-4"><FeatureGrid names={models.anomaly.features} values={aVals} onChange={setAt(setAVals)} /></div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={runAnomaly} loading={aLoading}>Detect anomalies</Button>
          <Button variant="secondary" onClick={() => { setAVals(models.anomaly.sample.map(String)); setAOut(null); setAError('') }}>Load sample values</Button>
          <Button variant="ghost" onClick={() => { setAVals(models.anomaly.features.map(() => '')); setAOut(null); setAError('') }}><Eraser size={15} /> Clear all</Button>
        </div>
        <div className="mt-3"><ErrorMessage message={aError} /></div>
        {aOut?.available && (
          <div className="mt-3 space-y-2 fade-in">
            {aOut.results.map((r, i) => (
              <div key={i} className={`rounded-xl border p-3 ${r.anomaly_detected ? 'border-red-200 bg-red-50/60 dark:border-red-500/30 dark:bg-red-500/5' : 'border-brand-200 bg-brand-50/50 dark:border-brand-500/25 dark:bg-brand-500/5'}`}>
                <div className="flex items-center gap-3">
                  {r.anomaly_detected ? <AlertTriangle size={18} className="shrink-0 text-red-500" /> : <CheckCircle2 size={18} className="shrink-0 text-brand-500" />}
                  <div className="flex-1 text-sm">
                    <span className="font-bold">{r.anomaly_detected ? 'Anomaly detected' : 'Normal pattern'}</span>
                    <span className="text-pine-700 dark:text-pine-100"> · score {r.anomaly_score}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${severityStyle[r.severity]}`}>{r.severity}</span>
                </div>
                {r.explanation && (
                  <p className="mt-2 border-t border-pine-200/70 pt-2 text-xs leading-relaxed text-pine-600 dark:border-white/10 dark:text-white">
                    <span className="font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">Why: </span>{r.explanation}
                  </p>
                )}
                <DriverChart items={r.top_contributors} />
              </div>
            ))}
          </div>
        )}
        {aOut && !aOut.available && <div className="mt-3"><ErrorMessage message={aOut.message} /></div>}
      </Card>

      {/* Forecast */}
      <Card hover={false}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Sparkles size={18} className="text-brand-600" /> Electricity Forecast <span className="text-xs font-semibold text-pine-600 dark:text-pine-100">· {models.forecast.model_type} → {models.forecast.target}{models.forecast.metrics?.R2 ? ` · R² ${Number(models.forecast.metrics.R2).toFixed(3)}` : ''}</span></h2>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${models.forecast.available ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'bg-red-100 text-red-700'}`}>
            {models.forecast.available ? 'Model loaded' : 'Model missing'}
          </span>
        </div>
        <div className="mt-4"><FeatureGrid names={models.forecast.features} values={fVals} onChange={setAt(setFVals)} /></div>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <div className="w-36">
            <label className="mb-1 block text-xs font-bold text-pine-700 dark:text-pine-100">Factor / unit (CO₂e)</label>
            <input type="number" step="any" min="0" value={factorVal} onChange={(e) => setFactorVal(e.target.value)} className="w-full rounded-xl border border-pine-200 bg-white px-3 py-2 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5" />
          </div>
          <Button onClick={runForecast} loading={fLoading}>Run forecast</Button>
          <Button variant="secondary" onClick={() => { setFVals(models.forecast.sample.map(String)); setFOut(null); setFError('') }}>Load sample values</Button>
          <Button variant="ghost" onClick={() => { setFVals(models.forecast.features.map(() => '')); setFOut(null); setFError('') }}><Eraser size={15} /> Clear all</Button>
        </div>
        <div className="mt-3"><ErrorMessage message={fError} /></div>
        {fOut?.available && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 fade-in">
            {fOut.results.map((r, i) => (
              <div key={i} className="rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-emerald-50 p-4 dark:border-brand-500/25 dark:from-brand-500/10 dark:to-transparent">
                <p className="text-[11px] font-bold uppercase tracking-wide text-pine-700 dark:text-pine-100">Day {i + 1}</p>
                <p className="mt-1 text-xl font-extrabold">{Number(r.forecast_value).toLocaleString()} <span className="text-xs font-semibold text-pine-600 dark:text-pine-100">units</span></p>
                <p className="text-sm font-bold text-brand-700 dark:text-brand-300">≈ {Number(r.forecast_co2e).toLocaleString()} kgCO₂e</p>
                {r.explanation && <p className="mt-2 text-xs leading-relaxed text-pine-600 dark:text-white"><span className="font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">Why: </span>{r.explanation}</p>}
                <DriverChart items={r.top_contributors} pos="#16a34a" neg="#f59e0b" unit=" units" />
              </div>
            ))}
          </div>
        )}
        {fOut && !fOut.available && <div className="mt-3"><ErrorMessage message={fOut.message} /></div>}
      </Card>

      {/* Recommendations — unlocked only after a prediction runs */}
      <Card hover={false}>
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><Lightbulb size={18} className="text-brand-600" /> Reduction Recommendations</h2>
        {!recsUnlocked ? (
          <div className="mt-3 flex flex-col items-center rounded-2xl border border-dashed border-pine-300/70 py-8 text-center dark:border-white/10">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pine-100 text-pine-700 dark:bg-white/5 dark:text-white"><Lock size={20} /></span>
            <p className="mt-3 font-bold">Locked until your first prediction</p>
            <p className="mt-1 max-w-sm text-sm text-pine-700 dark:text-pine-100">Run anomaly detection or any forecast above — personalized actions appear here right after.</p>
          </div>
        ) : recs.length === 0 ? (
          <p className="mt-3 text-sm text-pine-700 dark:text-pine-100">Log a few activities and personalized actions will appear here.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {recs.map((r, i) => (
              <div key={i} className="rounded-xl border border-pine-200/70 p-3.5 transition-all hover:border-brand-300 hover:shadow-soft dark:border-white/10 fade-in">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${severityStyle[r.priority]}`}>{r.priority}</span>
                  <p className="font-extrabold">{r.title}</p>
                </div>
                <p className="mt-1.5 text-sm text-pine-600 dark:text-pine-200">{r.detail}</p>
                <p className="mt-1.5 border-l-2 border-brand-400 pl-2.5 text-xs leading-relaxed text-pine-700 dark:text-white">
                  <span className="font-extrabold">Why: </span>{r.rationale}
                </p>
                <p className="mt-1 text-xs font-semibold text-brand-700 dark:text-brand-300">Expected impact: {r.expected_impact}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {(histA.length > 0 || histF.length > 0) && (
        <Card hover={false}>
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><History size={18} className="text-brand-600" /> Past runs <span className="text-xs font-semibold text-pine-600 dark:text-pine-100">· stored in database</span></h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-pine-700 dark:text-pine-100">Anomaly scans</p>
              <div className="space-y-1.5">
                {histA.map((h) => {
                  const det = h.results.filter((x) => x.anomaly_detected).length
                  return (
                    <div key={h.id} className="flex items-center justify-between rounded-xl bg-pine-50 px-3 py-2 text-sm dark:bg-white/5">
                      <span className="font-semibold">{new Date(h.created_at).toLocaleString()}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${det > 0 ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300' : 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'}`}>
                        {det}/{h.n_rows} anomalies
                      </span>
                    </div>
                  )
                })}
                {histA.length === 0 && <p className="text-xs text-pine-700 dark:text-pine-100">No scans yet.</p>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-pine-700 dark:text-pine-100">Forecasts</p>
              <div className="space-y-1.5">
                {histF.map((h) => {
                  const tot = h.results.reduce((s, x) => s + (x.forecast_co2e || 0), 0)
                  return (
                    <div key={h.id} className="flex items-center justify-between rounded-xl bg-pine-50 px-3 py-2 text-sm dark:bg-white/5">
                      <span className="font-semibold">{new Date(h.created_at).toLocaleString()}</span>
                      <span className="font-extrabold text-brand-700 dark:text-brand-300">≈ {Math.round(tot).toLocaleString()} kg</span>
                    </div>
                  )
                })}
                {histF.length === 0 && <p className="text-xs text-pine-700 dark:text-pine-100">No forecasts yet.</p>}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}

