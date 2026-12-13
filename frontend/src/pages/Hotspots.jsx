import { useEffect, useState } from 'react'
import { Card } from '../components/Card.jsx'
import { EmptyState } from '../components/Feedback.jsx'
import { Flame } from 'lucide-react'
import { CATEGORY_COLORS, colorFor } from '../utils/charts.js'
import api from '../services/api.js'

export function Hotspots() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api.get('/api/hotspots').then((r) => setData(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Hotspots</h1><p className="text-sm text-pine-700 dark:text-pine-100">Ranking emission sources…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Computing hotspots from real records…</p></Card>
      </div>
    )
  }
  if (!data || data.activity_count === 0) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Hotspots</h1><p className="text-sm text-pine-700 dark:text-pine-100">Highest-emission contributors, ranked.</p></div>
        <Card hover={false}><EmptyState icon={Flame} title="No hotspots yet" hint="Log activities and the biggest contributors by category, building and scope will rank here." /></Card>
      </div>
    )
  }
  const maxCat = Math.max(1, ...data.categories.map((c) => c.co2e))

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Hotspots</h1><p className="text-sm text-pine-700 dark:text-pine-100">{data.scope === 'organization' ? 'Organization-wide ranking' : 'Your personal ranking'} · {data.total_co2e} kg total</p></div>

      <Card>
        <h3 className="font-bold">Hotspot categories</h3>
        <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Ranked by CO₂e with share of total</p>
        <div className="space-y-3">
          {data.categories.map((c, i) => (
            <div key={c.name}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-bold">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-brand-500 text-[11px] font-extrabold text-white">#{i + 1}</span>
                  {c.name}
                </span>
                <span className="font-extrabold text-brand-700 dark:text-brand-300">{c.co2e} kg <span className="font-semibold text-pine-700 dark:text-pine-100">· {c.share}%</span></span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-pine-100 dark:bg-white/10">
                <div className={`h-full rounded-full transition-all duration-700 ${i === 0 ? 'bg-gradient-to-r from-red-500 to-amber-400' : 'bg-gradient-to-r from-brand-600 to-emerald-400'}`} style={{ width: `${(c.co2e / maxCat) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {data.buildings.length > 0 && (
          <Card hover={false}>
            <h3 className="font-bold">Hotspot buildings</h3>
            <div className="mt-3 space-y-2.5">
              {data.buildings.map((b, i) => (
                <div key={b.id} className="flex items-center gap-3 rounded-xl border border-pine-200/70 p-2.5 transition-all hover:border-brand-300 hover:shadow-soft dark:border-white/10">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${i === 0 ? 'bg-red-50 text-red-500 dark:bg-red-500/10' : 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300'}`}><Flame size={18} /></span>
                  <div className="flex-1"><p className="font-bold">{b.name}</p><p className="text-xs text-pine-700 dark:text-pine-100">{b.count} activities · {b.share}% of total</p></div>
                  <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800 dark:bg-brand-500/15 dark:text-brand-300">{b.co2e} kg</span>
                </div>
              ))}
            </div>
          </Card>
        )}
        <Card hover={false}>
          <h3 className="font-bold">Hotspot scopes</h3>
          <div className="mt-3 space-y-2">
            {data.scopes.map((s) => (
              <div key={s.name} className="flex items-center justify-between rounded-xl bg-pine-50 px-3 py-2.5 dark:bg-white/5">
                <span className="text-sm font-bold">{s.name} <span className="text-xs font-semibold text-pine-700 dark:text-pine-100">· {s.share}%</span></span>
                <span className="text-sm font-extrabold text-brand-700 dark:text-brand-300">{s.co2e} kg</span>
              </div>
            ))}
          </div>
          <h3 className="mb-1 mt-5 font-bold">Top activities</h3>
          <div className="space-y-1.5">
            {data.top_activities.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-brand-50/60 dark:hover:bg-white/5">
                <span className="font-semibold">{a.category} <span className="text-xs font-normal text-pine-700 dark:text-pine-100">· {a.date}</span></span>
                <span className="font-extrabold text-brand-700 dark:text-brand-300">{a.co2e} kg</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

