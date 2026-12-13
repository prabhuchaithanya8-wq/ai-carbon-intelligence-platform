import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calculator, Cloud, FlaskConical, ListOrdered } from 'lucide-react'
import { Card, StatCard } from '../components/Card.jsx'
import { EmptyState } from '../components/Feedback.jsx'
import Pager from '../components/Pager.jsx'
import api from '../services/api.js'

/** Dedicated carbon-calculation ledger: every record's formula, factor and source. */
export function Calculation() {
  const PAGE_SIZE = 10
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [summary, setSummary] = useState({ total_co2e: 0, count: 0 })
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.get('/api/activities', { params: { skip: page * PAGE_SIZE, limit: PAGE_SIZE } }),
      api.get('/api/analytics/summary'),
    ])
      .then(([a, s]) => {
        setRows(a.data)
        setTotalCount(Number(a.headers['x-total-count'] ?? a.data.length))
        setSummary(s.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page])

  const total = summary.total_co2e || 0
  const avg = summary.count ? total / summary.count : 0

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Calculation</h1><p className="text-sm text-pine-700 dark:text-pine-100">Loading calculations…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Fetching records…</p></Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Carbon Calculation</h1><p className="text-sm text-pine-700 dark:text-pine-100">CO₂e = Activity Quantity × Emission Factor — full traceability per record.</p></div>

      <Card hover={false}>
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl bg-gradient-to-r from-brand-600 to-emerald-500 px-4 py-3 text-center text-sm font-extrabold text-white shadow-soft">
          <span className="rounded-lg bg-white/20 px-2.5 py-1">Activity Quantity</span>×
          <span className="rounded-lg bg-white/20 px-2.5 py-1">Emission Factor</span>=
          <span className="rounded-lg bg-white px-2.5 py-1 text-brand-700">CO₂e (kg)</span>
        </p>
      </Card>

      {rows.length === 0 ? (
        <Card hover={false}>
          <EmptyState icon={Calculator} title="No calculations yet" hint="Log activities and each CO₂e calculation with its factor and source will appear here." />
          <div className="mt-4 text-center">
            <Link to="../activities" className="btn-shine inline-flex rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-soft hover:shadow-glow">Log activity</Link>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard title="Total calculated" value={`${Math.round(total * 100) / 100} kg`} sub={`${summary.count} records · all time`} icon={Cloud} />
            <StatCard title="Records" value={summary.count} sub="Individual calculations" icon={ListOrdered} />
            <StatCard title="Average / record" value={`${Math.round(avg * 100) / 100} kg`} sub="Mean CO₂e" icon={FlaskConical} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((r) => (
              <Card key={r.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-extrabold">{r.category}</p>
                  <span className="rounded-full bg-pine-50 px-2.5 py-0.5 text-[11px] font-bold text-pine-600 dark:bg-white/5 dark:text-white">{r.date} · {r.scope}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
                  <span className="rounded-lg border border-pine-200 bg-white px-2.5 py-1 font-bold dark:border-white/10 dark:bg-white/5">{r.quantity} {r.unit}</span>
                  <span className="font-extrabold text-pine-600 dark:text-pine-100">×</span>
                  <span className="rounded-lg border border-pine-200 bg-white px-2.5 py-1 font-bold dark:border-white/10 dark:bg-white/5">{r.factor_value ?? '?'} <span className="text-xs font-semibold text-pine-700 dark:text-pine-100">kg/{r.unit}</span></span>
                  <span className="font-extrabold text-pine-600 dark:text-pine-100">=</span>
                  <span className="rounded-lg bg-gradient-to-r from-brand-600 to-brand-500 px-2.5 py-1 font-extrabold text-white">{r.co2e} kg</span>
                </div>
                <p className="mt-2 text-xs text-pine-700 dark:text-pine-100">Factor source: {r.factor_source || 'unavailable'}{r.notes ? ` · Note: ${r.notes}` : ''}</p>
              </Card>
            ))}
          </div>
          <Pager page={page} totalPages={totalPages} total={totalCount} label="records" onChange={setPage} />
        </>
      )}
    </div>
  )
}
