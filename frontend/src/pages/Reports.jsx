import { useEffect, useState } from 'react'
import { Card, StatCard } from '../components/Card.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'
import { Target, Cloud, Flame, Download, FileText } from 'lucide-react'
import { Button } from '../components/Button.jsx'
import api, { friendlyError } from '../services/api.js'

export function Reports() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [dl, setDl] = useState('')

  useEffect(() => {
    api.get('/api/reports/summary').then((r) => setData(r.data)).catch((e) => setMsg(friendlyError(e))).finally(() => setLoading(false))
  }, [])

  const download = async (url, filename) => {
    setMsg(''); setDl(filename)
    try {
      const res = await api.get(url, { responseType: 'blob' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(res.data)
      link.download = filename
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
    } catch (e) {
      setMsg(e.response?.data instanceof Blob ? 'Export failed. Please try again.' : friendlyError(e))
    } finally {
      setDl('')
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Reports</h1><p className="text-sm text-pine-700 dark:text-pine-100">Building your report…</p></div>
        <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Aggregating data…</p></Card>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="space-y-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Reports</h1></div>
        <Card hover={false}><ErrorMessage message={msg || 'Could not load report data.'} /></Card>
      </div>
    )
  }

  const cats = Object.entries(data.by_category).sort((a, b) => b[1] - a[1])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Reports</h1><p className="text-sm text-pine-700 dark:text-pine-100">Summaries for {data.user.full_name} · {data.user.role.replace('_', ' ')}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" loading={dl === 'carbon_activities.csv'} onClick={() => download('/api/reports/activities.csv', 'carbon_activities.csv')}><Download size={15} /> CSV</Button>
          <Button loading={dl === 'carbon_report.pdf'} onClick={() => download('/api/reports/summary.pdf', 'carbon_report.pdf')}><Download size={15} /> PDF</Button>
        </div>
      </div>
      {msg && <ErrorMessage message={msg} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total CO₂e" value={`${data.total_co2e} kg`} sub={`${data.activity_count} activities`} icon={Cloud} />
        <StatCard title="Major source" value={data.major_source || '—'} sub="Highest category" icon={Flame} />
        <StatCard title="Targets" value={`${data.targets.filter((t) => t.status === 'completed').length}/${data.targets.length}`} sub="Completed" icon={Target} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card hover={false}>
          <h3 className="font-bold">Emissions by category</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-pine-700 dark:text-pine-100">
                <th className="border-b border-pine-200 px-2 py-2 dark:border-white/10">Category</th>
                <th className="border-b border-pine-200 px-2 py-2 text-right dark:border-white/10">kgCO₂e</th>
              </tr></thead>
              <tbody>
                {cats.map(([k, v]) => (
                  <tr key={k} className="transition-colors hover:bg-brand-50/60 dark:hover:bg-white/5">
                    <td className="border-b border-pine-100 px-2 py-2 font-semibold dark:border-white/5">{k}</td>
                    <td className="border-b border-pine-100 px-2 py-2 text-right font-bold text-brand-700 dark:border-white/5 dark:text-brand-300">{v}</td>
                  </tr>
                ))}
                {cats.length === 0 && <tr><td className="px-2 py-3 text-pine-700 dark:text-pine-100">No data yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
        <Card hover={false}>
          <h3 className="font-bold">Emissions by scope</h3>
          <div className="mt-3 space-y-2.5">
            {Object.entries(data.by_scope).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-xl bg-pine-50 px-3 py-2.5 dark:bg-white/5">
                <span className="text-sm font-bold">{k}</span>
                <span className="text-sm font-extrabold text-brand-700 dark:text-brand-300">{v} kg</span>
              </div>
            ))}
            {Object.keys(data.by_scope).length === 0 && <p className="text-sm text-pine-700 dark:text-pine-100">No data yet.</p>}
          </div>
          <h3 className="mt-5 font-bold">Target progress</h3>
          <div className="mt-2 space-y-2">
            {data.targets.map((t) => (
              <div key={t.id} className="text-sm">
                <div className="mb-1 flex justify-between"><span className="font-semibold">{t.title}</span><span className="font-bold text-brand-700 dark:text-brand-300">{t.progress_percentage}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-pine-100 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-emerald-400" style={{ width: `${t.progress_percentage}%` }} /></div>
              </div>
            ))}
            {data.targets.length === 0 && <p className="text-sm text-pine-700 dark:text-pine-100">No targets set.</p>}
          </div>
        </Card>
      </div>

      <Card hover={false}>
        <h3 className="font-bold">Top activities</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs uppercase text-pine-700 dark:text-pine-100">
              {['Date', 'Category', 'Qty', 'Scope', 'CO₂e (kg)'].map((h) => <th key={h} className="border-b border-pine-200 px-3 py-2 dark:border-white/10">{h}</th>)}
            </tr></thead>
            <tbody>
              {data.top_activities.map((a, i) => (
                <tr key={i} className="transition-colors hover:bg-brand-50/60 dark:hover:bg-white/5">
                  <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">{a.date}</td>
                  <td className="border-b border-pine-100 px-3 py-2 font-semibold dark:border-white/5">{a.category}</td>
                  <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">{a.quantity} {a.unit}</td>
                  <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">{a.scope}</td>
                  <td className="border-b border-pine-100 px-3 py-2 font-bold text-brand-700 dark:border-white/5 dark:text-brand-300">{a.co2e}</td>
                </tr>
              ))}
              {data.top_activities.length === 0 && <tr><td className="px-3 py-3 text-pine-700 dark:text-pine-100">No activities yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

