import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, StatCard } from '../components/Card.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { EmptyState, ErrorMessage } from '../components/Feedback.jsx'
import { Footprints, Cloud, TrendingDown, CalendarDays, Flame } from 'lucide-react'
import { CATEGORY_COLORS, SCOPE_COLORS, colorFor, chartTheme, tooltipStyle } from '../utils/charts.js'
import PeriodSelector, { PERIODS, periodCutoff } from '../components/PeriodSelector.jsx'
import api from '../services/api.js'

function useChartTheme() {
  const { theme } = useTheme()
  return chartTheme(theme)
}

export function Footprint() {
  const [acts, setActs] = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('all')
  const { tick } = useChartTheme()

  useEffect(() => {
    api.get('/api/activities').then((r) => setActs(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Footprint</h1><p className="text-sm text-pine-700 dark:text-pine-100">Loading your footprint…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Fetching analytics…</p></Card>
      </div>
    )
  }

  if (!acts.length) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Footprint</h1><p className="text-sm text-pine-700 dark:text-pine-100">Your emissions breakdown will appear here.</p></div>
        <Card hover={false}>
          <EmptyState icon={Footprints} title="No footprint yet" hint="Log activities and your CO₂e breakdown by category and scope will show up here." />
          <div className="mt-4 text-center">
            <Link to="../activities" className="btn-shine inline-flex rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-soft hover:shadow-glow">Log your first activity</Link>
          </div>
        </Card>
      </div>
    )
  }

  const range = PERIODS.find((p) => p.key === period)
  const cutoff = periodCutoff(range?.days)
  const filtered = cutoff ? acts.filter((a) => new Date(a.date).getTime() >= cutoff) : acts
  const rangeLabel = period === 'all' ? 'All time' : `Last ${range?.label}`
  const catMap = {}
  const scopeMap = {}
  for (const a of filtered) {
    catMap[a.category] = Math.round(((catMap[a.category] || 0) + a.co2e) * 100) / 100
    scopeMap[a.scope] = Math.round(((scopeMap[a.scope] || 0) + a.co2e) * 100) / 100
  }
  const cats = Object.entries(catMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const scopes = Object.entries(scopeMap).map(([name, value]) => ({ name, value }))
  const maxCat = Math.max(1, ...cats.map((c) => c.value))
  const total = Math.round(filtered.reduce((s, a) => s + a.co2e, 0) * 100) / 100
  const major = cats[0]?.name || null

  const DAY = 86400000
  const now = Date.now()
  const inRange = (d, from, to) => { const t = new Date(d).getTime(); return !isNaN(t) && t >= from && t < to }
  const last7 = acts.filter((a) => inRange(a.date, now - 7 * DAY, now + DAY)).reduce((s, a) => s + a.co2e, 0)
  const prev7 = acts.filter((a) => inRange(a.date, now - 14 * DAY, now - 7 * DAY)).reduce((s, a) => s + a.co2e, 0)
  const delta = prev7 > 0 ? ((last7 - prev7) / prev7) * 100 : null
  const top = [...filtered].sort((a, b) => b.co2e - a.co2e).slice(0, 5)

  const donut = (data, colors) => (
    <div className="relative">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} strokeWidth={0}>
            {data.map((d, i) => <Cell key={i} fill={colorFor(colors, d.name, i)} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-extrabold">{Number(total).toFixed(1)}</p>
        <p className="text-[11px] font-bold uppercase tracking-wide text-pine-700 dark:text-pine-100">kg CO₂e</p>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Footprint</h1><p className="text-sm text-pine-700 dark:text-pine-100">Your emissions, broken down by category and scope · {rangeLabel}.</p></div>
        <PeriodSelector value={period} onChange={setPeriod} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total footprint" value={`${Number(total).toFixed(1)} kg`} sub={`${filtered.length} activities · ${rangeLabel}`} icon={Cloud} />
        <StatCard title="Last 7 days" value={`${last7.toFixed(1)} kg`} sub={delta === null ? 'No prior week to compare' : `${delta <= 0 ? '↓' : '↑'} ${Math.abs(delta).toFixed(0)}% vs previous week`} icon={CalendarDays} />
        <StatCard title="Major source" value={major || '—'} sub={`Highest category · ${rangeLabel}`} icon={Flame} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card><h3 className="mb-1 font-bold">By category</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Where your CO₂e comes from</p>{donut(cats, CATEGORY_COLORS)}</Card>
        <Card><h3 className="mb-1 font-bold">By scope</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Scope 1 · 2 · 3 split</p>{donut(scopes, SCOPE_COLORS)}</Card>
      </div>

      <Card hover={false}>
        <h3 className="font-bold">Category ranking</h3>
        <div className="mt-3 space-y-3">
          {cats.map((c, i) => (
            <div key={c.name}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-bold">{c.name}</span>
                <span className="font-extrabold text-brand-700 dark:text-brand-300">{c.value.toFixed(2)} kg <span className="font-semibold text-pine-700 dark:text-pine-100">({total > 0 ? ((c.value / total) * 100).toFixed(0) : 0}%)</span></span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-pine-100 dark:bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-emerald-400 transition-all duration-700" style={{ width: `${(c.value / maxCat) * 100}%`, opacity: 1 - i * 0.08 }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card hover={false}>
          <h3 className="flex items-center gap-2 font-bold"><TrendingDown size={17} className="text-brand-600" /> Week comparison</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-pine-50 p-3 dark:bg-white/5"><p className="text-lg font-extrabold">{last7.toFixed(1)} kg</p><p className="text-xs text-pine-700 dark:text-pine-100">Last 7 days</p></div>
            <div className="rounded-xl bg-pine-50 p-3 dark:bg-white/5"><p className="text-lg font-extrabold">{prev7.toFixed(1)} kg</p><p className="text-xs text-pine-700 dark:text-pine-100">Previous 7 days</p></div>
          </div>
          {delta !== null && (
            <p className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${delta <= 0 ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' : 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300'}`}>
              {delta <= 0 ? `Down ${Math.abs(delta).toFixed(0)}% — great progress, keep it up!` : `Up ${delta.toFixed(0)}% — check your top activities below.`}
            </p>
          )}
        </Card>
        <Card hover={false}>
          <h3 className="font-bold">Top emitting activities</h3>
          <div className="mt-3 space-y-2">
            {top.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-xl border border-pine-200/70 p-2.5 transition-all hover:border-brand-300 hover:shadow-soft dark:border-white/10">
                <span className="h-8 w-1.5 rounded-full" style={{ background: colorFor(CATEGORY_COLORS, a.category) }} />
                <div className="flex-1 text-sm"><p className="font-bold">{a.category}</p><p className="text-xs text-pine-700 dark:text-pine-100">{a.date} · {a.quantity} {a.unit}</p></div>
                <span className="text-sm font-extrabold text-brand-700 dark:text-brand-300">{a.co2e} kg</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

