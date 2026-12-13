import { useEffect, useState } from 'react'
import { Card, StatCard } from '../components/Card.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid, BarChart, Bar } from 'recharts'
import { EmptyState, ErrorMessage } from '../components/Feedback.jsx'
import { Cloud, Building2, Flame, BarChart3 } from 'lucide-react'
import { CATEGORY_COLORS, SCOPE_COLORS, BRAND_GREEN, colorFor, chartTheme, tooltipStyle } from '../utils/charts.js'
import PeriodSelector, { PERIODS } from '../components/PeriodSelector.jsx'
import api, { friendlyError } from '../services/api.js'

function useChartTheme() {
  const { theme } = useTheme()
  return chartTheme(theme)
}

export function Analytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('30d')
  const { tick, grid } = useChartTheme()

  const days = PERIODS.find((p) => p.key === period)?.days ?? 30

  useEffect(() => {
    setLoading(true)
    api.get(`/api/analytics/institutional?days=${days}`)
      .then((r) => { setData(r.data); setError('') })
      .catch((e) => setError(friendlyError(e)))
      .finally(() => setLoading(false))
  }, [days])

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Analytics</h1><p className="text-sm text-pine-700 dark:text-pine-100">Crunching campus data…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Aggregating buildings, campuses and trends…</p></Card>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Analytics</h1></div>
        <Card hover={false}><ErrorMessage message={error || 'Could not load analytics.'} /></Card>
      </div>
    )
  }

  const cats = Object.entries(data.by_category).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const scopes = Object.entries(data.by_scope).map(([name, value]) => ({ name, value }))
  const maxB = Math.max(1, ...data.buildings.map((b) => b.co2e))

  const donut = (items, colors) => (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie data={items} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} strokeWidth={0}>
          {items.map((d, i) => <Cell key={i} fill={colorFor(colors, d.name, i)} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
      </PieChart>
    </ResponsiveContainer>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Analytics</h1><p className="text-sm text-pine-700 dark:text-pine-100">{data.organization} · live institutional aggregation · {period === 'all' ? 'All time' : `Last ${PERIODS.find((p) => p.key === period)?.label}`}</p></div>
        <PeriodSelector value={period} onChange={setPeriod} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total CO₂e" value={`${data.total_co2e} kg`} sub={`${data.activity_count} activities`} icon={Cloud} />
        <StatCard title="Buildings tracked" value={data.building_count} sub="Across all campuses" icon={Building2} />
        <StatCard title="Top building" value={data.top_building || '—'} sub="Highest emissions" icon={Flame} />
        <StatCard title="Major source" value={data.major_source || '—'} sub="Top category" icon={BarChart3} />
      </div>

      {data.activity_count === 0 ? (
        <Card hover={false}>
          <EmptyState icon={BarChart3} title="No analytics yet" hint="Log activities across your buildings and campus-wide trends, comparisons and breakdowns will appear here." />
        </Card>
      ) : (
        <>
          <Card>
            <h3 className="font-bold">30-day emission trend</h3>
            <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Daily CO₂e across the organization</p>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.trend} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                <defs>
                  <linearGradient id="instTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={BRAND_GREEN} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={BRAND_GREEN} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={grid} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fill: tick, fontSize: 10 }} axisLine={false} tickLine={false} interval={Math.max(0, Math.floor(data.trend.length / 10))} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fill: tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => `Date: ${d}`} />
                <Area type="monotone" dataKey="co2e" stroke={BRAND_GREEN} strokeWidth={3} fill="url(#instTrend)" dot={false} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h3 className="font-bold">Building comparison</h3>
              <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Ranked by total CO₂e</p>
              <ResponsiveContainer width="100%" height={Math.max(220, data.buildings.length * 52)}>
                <BarChart data={data.buildings} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 8 }}>
                  <CartesianGrid stroke={grid} strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={{ fill: tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fill: tick, fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v, _n, p) => [`${v} kg · ${p.payload.count} activities`, 'CO₂e']} />
                  <Bar dataKey="co2e" fill={BRAND_GREEN} radius={[0, 8, 8, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <h3 className="font-bold">Campus comparison</h3>
              <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Ranked by total CO₂e</p>
              <div className="space-y-3 pt-1">
                {data.campuses.map((c) => (
                  <div key={c.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-bold">{c.name}</span>
                      <span className="font-extrabold text-brand-700 dark:text-brand-300">{c.co2e} kg <span className="font-semibold text-pine-700 dark:text-pine-100">· {c.count} acts</span></span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-pine-100 dark:bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-emerald-400 transition-all duration-700" style={{ width: `${(c.co2e / maxB) * 100}%` }} />
                    </div>
                  </div>
                ))}
                {data.campuses.length === 0 && <p className="text-sm text-pine-700 dark:text-pine-100">No campuses found.</p>}
              </div>
              <h3 className="mb-1 mt-5 font-bold">Building leaderboard</h3>
              <div className="space-y-2">
                {data.buildings.slice(0, 5).map((b, i) => (
                  <div key={b.id} className="flex items-center gap-3 rounded-xl border border-pine-200/70 px-3 py-2 transition-all hover:border-brand-300 hover:shadow-soft dark:border-white/10">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-brand-500 text-xs font-extrabold text-white">#{i + 1}</span>
                    <div className="flex-1 text-sm"><p className="font-bold">{b.name}</p><p className="text-xs text-pine-700 dark:text-pine-100">{b.campus} · {b.count} activities</p></div>
                    <span className="text-sm font-extrabold text-brand-700 dark:text-brand-300">{b.co2e} kg</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card><h3 className="mb-1 font-bold">By category</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Organization-wide split</p>{donut(cats, CATEGORY_COLORS)}</Card>
            <Card><h3 className="mb-1 font-bold">By scope</h3><p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Scope 1 · 2 · 3 split</p>{donut(scopes, SCOPE_COLORS)}</Card>
          </div>
        </>
      )}
    </div>
  )
}

