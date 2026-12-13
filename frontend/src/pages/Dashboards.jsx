import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, AreaChart, Area } from 'recharts'
import { Cloud, CalendarDays, TrendingDown, Flame, Target, Lightbulb, TrendingUp } from 'lucide-react'
import { Card, StatCard } from '../components/Card.jsx'
import { EmptyState } from '../components/Feedback.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { BRAND_GREEN, CATEGORY_COLORS, SCOPE_COLORS, colorFor, chartTheme, tooltipStyle } from '../utils/charts.js'
import api from '../services/api.js'

function useChartTheme() {
  const { theme } = useTheme()
  return chartTheme(theme)
}

function Donut({ data, colors, height = 260 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3} strokeWidth={0}>
          {data.map((d, i) => <Cell key={i} fill={colorFor(colors, d.name, i)} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
      </PieChart>
    </ResponsiveContainer>
  )
}

function entriesOf(obj) {
  return Object.entries(obj || {}).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
}

const prioStyle = {
  high: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  low: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
}

function ForecastStrip({ auto, to, note }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold"><TrendingUp size={17} className="text-brand-600" /> 7-day outlook</h3>
        <Link to={to} className="text-sm font-bold text-brand-700 hover:underline dark:text-brand-300">Forecast →</Link>
      </div>
      {!auto ? (
        <p className="mt-2 text-sm text-pine-700 dark:text-pine-100">Log a few active days to unlock your projection. {note}</p>
      ) : (
        <>
          <p className="mt-1 text-2xl font-extrabold">≈ {Math.round(auto.results.reduce((s, r) => s + r.predicted_co2e, 0))} <span className="text-sm font-semibold text-pine-700 dark:text-pine-100">kgCO₂e</span></p>
          <div className="h-20">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={auto.results}>
                <Area type="monotone" dataKey="predicted_co2e" stroke={BRAND_GREEN} strokeWidth={2.5} fill={BRAND_GREEN} fillOpacity={0.18} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {note && <p className="text-[11px] text-pine-700 dark:text-pine-100">{note}</p>}
        </>
      )}
    </Card>
  )
}

function RecsStrip({ recs, to }) {
  const top = (recs || []).slice(0, 2)
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold"><Lightbulb size={17} className="text-brand-600" /> Top actions</h3>
        <Link to={to} className="text-sm font-bold text-brand-700 hover:underline dark:text-brand-300">AI Insights →</Link>
      </div>
      {top.length === 0 ? (
        <p className="mt-2 text-sm text-pine-700 dark:text-pine-100">Run a prediction on the AI Insights page to unlock personalized actions.</p>
      ) : (
        <div className="mt-2 space-y-2">
          {top.map((r, i) => (
            <div key={i} className="flex items-start gap-2 rounded-xl bg-pine-50 p-2.5 dark:bg-white/5">
              <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${prioStyle[r.priority]}`}>{r.priority}</span>
              <div className="min-w-0 text-sm"><p className="truncate font-bold">{r.title}</p><p className="line-clamp-2 text-xs text-pine-700 dark:text-pine-100">{r.rationale}</p></div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function dailyTrend(acts, days = 14) {
  const map = {}
  for (const a of acts) map[a.date] = (map[a.date] || 0) + a.co2e
  const out = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    out.push({ day: d.slice(5), co2e: Math.round((map[d] || 0) * 100) / 100 })
  }
  return out
}

function weekSums(acts) {
  const now = Date.now()
  const DAY = 86400000
  const inR = (d, f, t) => { const x = new Date(d).getTime(); return !isNaN(x) && x >= f && x < t }
  const last7 = acts.filter((a) => inR(a.date, now - 7 * DAY, now + DAY)).reduce((s, a) => s + a.co2e, 0)
  const prev7 = acts.filter((a) => inR(a.date, now - 14 * DAY, now - 7 * DAY)).reduce((s, a) => s + a.co2e, 0)
  return { last7, prev7, delta: prev7 > 0 ? ((last7 - prev7) / prev7) * 100 : null }
}

export function PersonalDashboard() {
  const [summary, setSummary] = useState(null)
  const [acts, setActs] = useState([])
  const [targets, setTargets] = useState([])
  const [auto, setAuto] = useState(null)
  const [recs, setRecs] = useState([])
  const [loading, setLoading] = useState(true)
  const t = useChartTheme()

  useEffect(() => {
    const safe = (p) => p.then((r) => r.data).catch(() => null)
    Promise.all([api.get('/api/analytics/summary'), api.get('/api/activities'), api.get('/api/targets'), safe(api.get('/api/ai/forecast-auto?days=7')), safe(api.get('/api/recommendations'))])
      .then(([s, a, tg, au, rc]) => { setSummary(s.data); setActs(a.data); setTargets(tg.data); setAuto(au); setRecs(rc?.recommendations || []) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const cats = useMemo(() => entriesOf(summary?.by_category), [summary])
  const scopes = useMemo(() => entriesOf(summary?.by_scope), [summary])
  const trend = useMemo(() => dailyTrend(acts), [acts])
  const { last7, delta } = useMemo(() => weekSums(acts), [acts])
  const activeTarget = targets.find((x) => x.status === 'active') || targets[0]

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Personal Dashboard</h1><p className="text-sm text-pine-700 dark:text-pine-100">Loading live data…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Fetching your carbon data…</p></Card>
      </div>
    )
  }

  if (!acts.length) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Personal Dashboard</h1><p className="text-sm text-pine-700 dark:text-pine-100">Your carbon overview at a glance.</p></div>
        <Card hover={false}>
          <EmptyState icon={Cloud} title="No data yet" hint="Log activities and your live dashboard — trends, breakdowns and targets — will appear here." />
          <div className="mt-4 text-center">
            <Link to="/app/personal/activities" className="btn-shine inline-flex rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-soft hover:shadow-glow">Log your first activity</Link>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Personal Dashboard</h1><p className="text-sm text-pine-700 dark:text-pine-100">Live from your logged activities.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total CO₂e" value={`${summary?.total_co2e ?? 0} kg`} sub={`${summary?.count ?? 0} activities`} icon={Cloud} />
        <StatCard title="Last 7 days" value={`${last7.toFixed(1)} kg`} sub={delta === null ? 'No prior week' : `${delta <= 0 ? '↓' : '↑'} ${Math.abs(delta).toFixed(0)}% vs prior week`} icon={CalendarDays} />
        <StatCard title="Major source" value={summary?.major_source || '—'} sub="Focus reduction here" icon={Flame} />
        <StatCard title="Target progress" value={activeTarget ? `${activeTarget.progress_percentage}%` : '—'} sub={activeTarget ? activeTarget.title : 'No targets yet'} icon={Target} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ForecastStrip auto={auto} to="/app/personal/forecast" />
        <RecsStrip recs={recs} to="/app/personal/insights" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-bold">14-day carbon trend</h3>
          <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Daily CO₂e from your history</p>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
              <defs>
                <linearGradient id="persTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BRAND_GREEN} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={BRAND_GREEN} stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fill: t.tick, fontSize: 11 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fill: t.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="co2e" stroke={BRAND_GREEN} strokeWidth={3} fill="url(#persTrend)" dot={false} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card><h3 className="mb-1 font-bold">Category-wise emissions</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Live split</p><Donut data={cats} colors={CATEGORY_COLORS} /></Card>
      </div>
      <Card><h3 className="mb-1 font-bold">Scope-wise emissions</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Scope 1 · 2 · 3 split</p><Donut data={scopes} colors={SCOPE_COLORS} /></Card>
    </div>
  )
}

export function InstitutionalDashboard() {
  const [data, setData] = useState(null)
  const [targets, setTargets] = useState([])
  const [auto, setAuto] = useState(null)
  const [recs, setRecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const t = useChartTheme()

  useEffect(() => {
    const safe = (p) => p.then((r) => r.data).catch(() => null)
    Promise.all([api.get('/api/analytics/institutional'), api.get('/api/targets'), safe(api.get('/api/ai/forecast-auto?days=7')), safe(api.get('/api/recommendations'))])
      .then(([a, tg, au, rc]) => { setData(a.data); setTargets(tg.data); setAuto(au); setRecs(rc?.recommendations || []) })
      .catch(() => setError('Could not load institutional analytics.'))
      .finally(() => setLoading(false))
  }, [])

  const cats = useMemo(() => entriesOf(data?.by_category), [data])
  const scopes = useMemo(() => entriesOf(data?.by_scope), [data])
  const period30 = useMemo(() => (data?.trend || []).reduce((s, d) => s + d.co2e, 0), [data])
  const activeTarget = targets.find((x) => x.status === 'active') || targets[0]

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Institutional Dashboard</h1><p className="text-sm text-pine-700 dark:text-pine-100">Loading live data…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Aggregating campus data…</p></Card>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Institutional Dashboard</h1></div>
        <Card hover={false}><p className="text-sm text-pine-700 dark:text-pine-100">{error}</p></Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Institutional Dashboard</h1><p className="text-sm text-pine-700 dark:text-pine-100">{data.organization} · live campus data</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total CO₂e" value={`${data.total_co2e} kg`} sub={`${data.activity_count} activities`} icon={Cloud} />
        <StatCard title="Last 30 days" value={`${Math.round(period30)} kg`} sub="Current period" icon={CalendarDays} />
        <StatCard title="Major source" value={data.major_source || '—'} sub={data.top_building ? `${data.top_building} leads` : 'No data yet'} icon={Flame} />
        <StatCard title="Target progress" value={activeTarget ? `${activeTarget.progress_percentage}%` : '—'} sub={activeTarget ? activeTarget.title : 'No targets yet'} icon={Target} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ForecastStrip auto={auto} to="/app/institutional/forecast" note="Projected from your own logged history." />
        <RecsStrip recs={recs} to="/app/institutional/insights" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-bold">30-day carbon trend</h3>
          <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Daily organization-wide CO₂e</p>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.trend} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
              <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fill: t.tick, fontSize: 10 }} axisLine={false} tickLine={false} interval={5} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fill: t.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="co2e" stroke={BRAND_GREEN} strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <h3 className="font-bold">Building comparison</h3>
          <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Live ranking by CO₂e</p>
          {data.buildings.length === 0 ? <p className="py-10 text-center text-sm text-pine-700 dark:text-pine-100">No building data yet.</p> : (
            <ResponsiveContainer width="100%" height={Math.max(220, data.buildings.length * 52)}>
              <BarChart data={data.buildings} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 8 }}>
                <CartesianGrid stroke={t.grid} strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fill: t.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fill: t.tick, fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v, _n, p) => [`${v} kg · ${p.payload.count} activities`, 'CO₂e']} />
                <Bar dataKey="co2e" fill={BRAND_GREEN} radius={[0, 8, 8, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><h3 className="mb-1 font-bold">Category-wise</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Live split</p>{cats.length ? <Donut data={cats} colors={CATEGORY_COLORS} /> : <p className="py-8 text-center text-sm text-pine-700 dark:text-pine-100">No data yet.</p>}</Card>
        <Card><h3 className="mb-1 font-bold">Scope-wise</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Live split</p>{scopes.length ? <Donut data={scopes} colors={SCOPE_COLORS} /> : <p className="py-8 text-center text-sm text-pine-700 dark:text-pine-100">No data yet.</p>}</Card>
      </div>
      <Card hover={false}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">Hotspot preview</h3>
          <Link to="/app/institutional/hotspots" className="text-sm font-bold text-brand-700 hover:underline dark:text-brand-300">View all hotspots →</Link>
        </div>
        <div className="mt-3 space-y-2">
          {data.buildings.slice(0, 3).map((b, i) => (
            <div key={b.id} className="flex items-center gap-3 rounded-xl border border-pine-200/70 px-3 py-2 dark:border-white/10">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-brand-500 text-xs font-extrabold text-white">#{i + 1}</span>
              <div className="flex-1 text-sm"><p className="font-bold">{b.name}</p><p className="text-xs text-pine-700 dark:text-pine-100">{b.campus}</p></div>
              <span className="text-sm font-extrabold text-brand-700 dark:text-brand-300">{b.co2e} kg</span>
            </div>
          ))}
          {data.buildings.length === 0 && <p className="text-sm text-pine-700 dark:text-pine-100">Log activities to surface hotspots.</p>}
        </div>
      </Card>
    </div>
  )
}

// Re-export shared helpers for other pages
export { entriesOf }
