import { useEffect, useState } from 'react'
import { History as HistoryIcon, Pencil, Trash2 } from 'lucide-react'
import { Card } from '../components/Card.jsx'
import { Input, Select } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { ErrorMessage, EmptyState } from '../components/Feedback.jsx'
import { Modal } from '../components/Modal.jsx'
import Pager from '../components/Pager.jsx'
import { CATEGORIES, UNITS, SCOPES } from '../data/mockData.js'
import api, { friendlyError } from '../services/api.js'

export function History() {
  const PAGE_SIZE = 10
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ category: '', quantity: '', unit: '', date: '', scope: '', notes: '' })
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const load = (p = page) => {
    setLoading(true)
    api.get('/api/activities', { params: { skip: p * PAGE_SIZE, limit: PAGE_SIZE } })
      .then((r) => { setRows(r.data); setTotal(Number(r.headers['x-total-count'] ?? r.data.length)) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }
  useEffect(() => { load(page) }, [page])

  const openEdit = (r) => {
    setEditing(r.id)
    setForm({ category: r.category, quantity: String(r.quantity), unit: r.unit, date: r.date, scope: r.scope, notes: r.notes || '' })
    setMsg('')
  }
  const set = (k) => (e) => {
    const v = { ...form, [k]: e.target.value }
    if (k === 'category' && UNITS[e.target.value]) v.unit = UNITS[e.target.value]
    setForm(v)
  }

  const save = async (e) => {
    e.preventDefault()
    setMsg('')
    setSaving(true)
    try {
      await api.put(`/api/activities/${editing}`, { ...form, quantity: Number(form.quantity) })
      setEditing(null); load()
    } catch (err) { setMsg(friendlyError(err)) } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this activity record?')) return
    try {
      await api.delete(`/api/activities/${id}`)
      if (rows.length === 1 && page > 0) setPage(page - 1)
      else load()
    } catch (err) { setMsg(friendlyError(err)) }
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">History</h1><p className="text-sm text-pine-700 dark:text-pine-100">Every activity record. Edit or delete anytime.</p></div>
      {msg && <ErrorMessage message={msg} />}
      <Card hover={false}>
        {loading ? <p className="text-sm text-pine-700 dark:text-pine-100">Loading…</p> : rows.length === 0 ? (
          <EmptyState icon={HistoryIcon} title="No activities yet" hint="Log your first activity from the Activities page." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead><tr className="text-left text-xs uppercase text-pine-700 dark:text-pine-100">
                {['Date', 'Category', 'Qty', 'Scope', 'CO₂e (kg)', 'Notes', ''].map((h) => <th key={h} className="border-b border-pine-200 px-3 py-2 dark:border-white/10">{h}</th>)}
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-brand-50/60 dark:hover:bg-white/5">
                    <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">{r.date}</td>
                    <td className="border-b border-pine-100 px-3 py-2 font-semibold dark:border-white/5">{r.category}</td>
                    <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">{r.quantity} {r.unit}</td>
                    <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">{r.scope}</td>
                    <td className="border-b border-pine-100 px-3 py-2 font-bold text-brand-700 dark:border-white/5 dark:text-brand-300">{r.co2e}</td>
                    <td className="border-b border-pine-100 px-3 py-2 text-pine-700 dark:border-white/5 dark:text-pine-100">{r.notes || '—'}</td>
                    <td className="border-b border-pine-100 px-3 py-2 dark:border-white/5">
                      <span className="flex gap-1">
                        <button onClick={() => openEdit(r)} aria-label="Edit activity" className="rounded-lg p-1.5 text-pine-700 transition-all hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-white/10 dark:text-pine-100"><Pencil size={14} /></button>
                        <button onClick={() => remove(r.id)} aria-label="Delete activity" className="rounded-lg p-1.5 text-pine-700 transition-all hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:text-pine-100"><Trash2 size={14} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && rows.length > 0 && <Pager page={page} totalPages={totalPages} total={total} label="activities" onChange={setPage} />}
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit activity">
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><ErrorMessage message={msg} /></div>
          <Select label="Category" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select label="Scope" value={form.scope} onChange={set('scope')}>
            {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Input label="Quantity" type="number" min="0" step="any" value={form.quantity} onChange={set('quantity')} required />
          <Input label="Unit" value={form.unit} onChange={set('unit')} required />
          <Input label="Date" type="date" value={form.date} onChange={set('date')} required />
          <Input label="Notes" value={form.notes} onChange={set('notes')} placeholder="Enter notes" />
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" loading={saving} className="flex-1">Save changes</Button>
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

