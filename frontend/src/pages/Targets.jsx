import { useEffect, useMemo, useState } from 'react'
import { Target, Plus, Pencil, Trash2 } from 'lucide-react'
import { Card, StatCard } from '../components/Card.jsx'
import { Input, Select } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { Modal } from '../components/Modal.jsx'
import { EmptyState, ErrorMessage } from '../components/Feedback.jsx'
import { CATEGORIES, SCOPES } from '../data/mockData.js'
import api, { friendlyError } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const statusStyle = {
  active: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  overdue: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
}

const todayStr = () => new Date().toISOString().slice(0, 10)
const monthAhead = () => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
const emptyForm = () => ({
  title: '', baseline_emission: '', target_emission: '',
  start_date: todayStr(), deadline: monthAhead(),
  scope: '', category: '', organization_id: '', campus_id: '', building_id: '',
})

export default function Targets() {
  const { user } = useAuth()
  const institutional = user?.role === 'INSTITUTIONAL_USER'
  const [targets, setTargets] = useState([])
  const [orgs, setOrgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [msg, setMsg] = useState({ error: '', ok: '' })
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => {
    const v = e.target.value
    // cascade reset
    if (k === 'organization_id') setForm({ ...form, organization_id: v, campus_id: '', building_id: '' })
    else if (k === 'campus_id') setForm({ ...form, campus_id: v, building_id: '' })
    else setForm({ ...form, [k]: v })
  }

  const load = () => {
    setLoading(true)
    Promise.all([
      api.get('/api/targets'),
      institutional ? api.get('/api/organizations') : Promise.resolve({ data: [] }),
    ])
      .then(([t, o]) => { setTargets(t.data); setOrgs(o.data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const nameMaps = useMemo(() => {
    const org = {}, camp = {}, bld = {}
    for (const o of orgs) {
      org[o.id] = o.name
      for (const c of o.campuses || []) {
        camp[c.id] = c.name
        for (const b of c.buildings || []) bld[b.id] = b.name
      }
    }
    return { org, camp, bld }
  }, [orgs])

  const campuses = useMemo(() => {
    if (!form.organization_id) return []
    return orgs.find((o) => String(o.id) === String(form.organization_id))?.campuses || []
  }, [orgs, form.organization_id])

  const buildings = useMemo(() => {
    if (!form.campus_id) return []
    return campuses.find((c) => String(c.id) === String(form.campus_id))?.buildings || []
  }, [campuses, form.campus_id])

  const scopePath = (t) => [t.organization_id && nameMaps.org[t.organization_id], t.campus_id && nameMaps.camp[t.campus_id], t.building_id && nameMaps.bld[t.building_id]].filter(Boolean).join(' / ')

  const summary = useMemo(() => {
    const s = { total: targets.length, active: 0, completed: 0, overdue: 0, avg: 0 }
    for (const t of targets) {
      if (t.status === 'completed') s.completed++
      else if (t.status === 'overdue') s.overdue++
      else s.active++
      s.avg += t.progress_percentage
    }
    s.avg = s.total ? Math.round(s.avg / s.total) : 0
    return s
  }, [targets])

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setMsg({ error: '', ok: '' }); setModal(true) }
  const openEdit = (t) => {
    setEditing(t.id)
    setForm({
      title: t.title,
      baseline_emission: String(t.baseline_emission),
      target_emission: String(t.target_emission),
      start_date: t.start_date, deadline: t.deadline,
      scope: t.scope || '', category: t.category || '',
      organization_id: t.organization_id ? String(t.organization_id) : '',
      campus_id: t.campus_id ? String(t.campus_id) : '',
      building_id: t.building_id ? String(t.building_id) : '',
    })
    setMsg({ error: '', ok: '' }); setModal(true)
  }

  const save = async (e) => {
    e.preventDefault()
    setMsg({ error: '', ok: '' })
    if (!form.title.trim()) return setMsg({ error: 'Enter a target title.', ok: '' })
    if (!(Number(form.baseline_emission) >= 0) || !(Number(form.target_emission) >= 0))
      return setMsg({ error: 'Baseline and target must be valid numbers (≥ 0).', ok: '' })
    if (Number(form.target_emission) > Number(form.baseline_emission))
      return setMsg({ error: 'Target emission must not exceed baseline emission.', ok: '' })
    if (!form.start_date || !form.deadline) return setMsg({ error: 'Start date and deadline are required.', ok: '' })
    if (form.deadline < form.start_date) return setMsg({ error: 'Deadline must not be before start date.', ok: '' })
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        baseline_emission: Number(form.baseline_emission),
        target_emission: Number(form.target_emission),
        start_date: form.start_date, deadline: form.deadline,
        scope: form.scope || null, category: form.category || null,
      }
      if (institutional) {
        payload.organization_id = form.organization_id ? Number(form.organization_id) : null
        payload.campus_id = form.campus_id ? Number(form.campus_id) : null
        payload.building_id = form.building_id ? Number(form.building_id) : null
      }
      if (editing) await api.put(`/api/targets/${editing}`, payload)
      else await api.post('/api/targets', payload)
      setModal(false); setMsg({ error: '', ok: '' }); load()
    } catch (err) {
      setMsg({ error: friendlyError(err), ok: '' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this target?')) return
    try { await api.delete(`/api/targets/${id}`); load() } catch (err) { setMsg({ error: friendlyError(err), ok: '' }) }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Targets</h1><p className="text-sm text-pine-700 dark:text-pine-100">Reduction goals with live progress from your emission data.</p></div>
        <Button onClick={openCreate}><Plus size={16} /> Create Target</Button>
      </div>
      {msg.error && !modal && <ErrorMessage message={msg.error} />}

      {!loading && targets.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total targets" value={summary.total} sub={`${summary.avg}% avg progress`} icon={Target} />
          <StatCard title="Active" value={summary.active} sub="In progress" icon={Target} />
          <StatCard title="Completed" value={summary.completed} sub="Goals reached" icon={Target} />
          <StatCard title="Overdue" value={summary.overdue} sub="Past deadline" icon={Target} />
        </div>
      )}

      {loading ? <Card hover={false}><p className="animate-pulse text-sm text-pine-700 dark:text-pine-100">Loading targets…</p></Card>
        : targets.length === 0 ? (
          <Card hover={false}>
            <EmptyState icon={Target} title="No targets yet" hint="Create your first carbon-reduction target — progress is calculated automatically from stored emissions." />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {targets.map((t) => (
              <Card key={t.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">{t.title}</p>
                    <p className="mt-0.5 text-xs text-pine-700 dark:text-pine-100">
                      {[t.category, t.scope].filter(Boolean).join(' · ') || 'All activities'} · {t.start_date} → {t.deadline}
                    </p>
                    {institutional && scopePath(t) && <p className="mt-0.5 truncate text-xs font-semibold text-brand-700 dark:text-brand-300">{scopePath(t)}</p>}
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusStyle[t.status]}`}>{t.status}</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                  <div className="rounded-xl bg-pine-50 p-2 dark:bg-white/5"><p className="font-extrabold">{t.baseline_emission}</p><p className="text-[11px] text-pine-700 dark:text-pine-100">Baseline</p></div>
                  <div className="rounded-xl bg-pine-50 p-2 dark:bg-white/5"><p className="font-extrabold text-brand-700 dark:text-brand-300">{t.current_emission}</p><p className="text-[11px] text-pine-700 dark:text-pine-100">Current</p></div>
                  <div className="rounded-xl bg-pine-50 p-2 dark:bg-white/5"><p className="font-extrabold">{t.target_emission}</p><p className="text-[11px] text-pine-700 dark:text-pine-100">Target</p></div>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-pine-100 dark:bg-white/10">
                  <div className={`h-full rounded-full transition-all duration-700 ${t.status === 'completed' ? 'bg-gradient-to-r from-emerald-500 to-brand-400' : t.status === 'overdue' ? 'bg-gradient-to-r from-red-500 to-amber-400' : 'bg-gradient-to-r from-brand-600 to-emerald-400'}`} style={{ width: `${t.progress_percentage}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-brand-700 dark:text-brand-300">{t.progress_percentage}% · {t.remaining_emission} kg remaining</span>
                  <div className="flex gap-1.5">
                    <button onClick={() => openEdit(t)} aria-label="Edit target" className="rounded-lg p-1.5 text-pine-700 transition-all hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-white/10 dark:text-pine-100"><Pencil size={15} /></button>
                    <button onClick={() => remove(t.id)} aria-label="Delete target" className="rounded-lg p-1.5 text-pine-700 transition-all hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:text-pine-100"><Trash2 size={15} /></button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit target' : 'Create reduction target'}>
        <form onSubmit={save} className="space-y-4">
          <ErrorMessage message={msg.error} />
          <Input label="Title" placeholder="Enter target title" value={form.title} onChange={set('title')} required />
          {institutional && (
            <div className="grid gap-3 rounded-2xl border border-brand-200/60 bg-brand-50/40 p-3 dark:border-brand-500/20 dark:bg-brand-500/5">
              <Select label="Organization" value={form.organization_id} onChange={set('organization_id')}>
                <option value="">Whole account</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Campus" value={form.campus_id} onChange={set('campus_id')} disabled={!form.organization_id}>
                  <option value="">All campuses</option>
                  {campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Select label="Building" value={form.building_id} onChange={set('building_id')} disabled={!form.campus_id}>
                  <option value="">All buildings</option>
                  {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={set('category')}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Scope" value={form.scope} onChange={set('scope')}>
              <option value="">All scopes</option>
              {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Baseline emission (kgCO₂e)" type="number" min="0" step="any" placeholder="Enter baseline" value={form.baseline_emission} onChange={set('baseline_emission')} required />
            <Input label="Target emission (kgCO₂e)" type="number" min="0" step="any" placeholder="Enter target" value={form.target_emission} onChange={set('target_emission')} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start date" type="date" value={form.start_date} onChange={set('start_date')} required />
            <Input label="Deadline" type="date" value={form.deadline} onChange={set('deadline')} required />
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={saving} className="flex-1">{editing ? 'Save changes' : 'Create target'}</Button>
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
