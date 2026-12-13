import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Plus, Pencil, Trash2, FlaskConical } from 'lucide-react'
import { Card } from '../components/Card.jsx'
import { Input, Select, TextArea } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { ErrorMessage, EmptyState } from '../components/Feedback.jsx'
import { CATEGORIES, UNITS, SCOPES } from '../data/mockData.js'
import api, { friendlyError } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const today = () => new Date().toISOString().slice(0, 10)

export function ActivityForm({ institutional }) {
  const { user } = useAuth()
  const [form, setForm] = useState({ category: 'Electricity', quantity: '', unit: 'kWh', date: today(), scope: 'Scope 2', notes: '', campus_id: '', building_id: '', latitude: '', longitude: '' })
  const [msg, setMsg] = useState({ error: '', ok: '' })
  const [loading, setLoading] = useState(false)
  const [orgs, setOrgs] = useState([])
  const miniDivRef = useRef(null)
  const miniMapRef = useRef(null)
  const pickMarkerRef = useRef(null)
  const refMarkerRef = useRef(null)
  const set = (k) => (e) => {
    const v = { ...form, [k]: e.target.value }
    if (k === 'category' && UNITS[e.target.value]) v.unit = UNITS[e.target.value]
    if (k === 'campus_id') v.building_id = ''
    setForm(v)
  }

  const reloadOrgs = () => api.get('/api/organizations').then((r) => setOrgs(r.data)).catch(() => {})
  useEffect(() => {
    if (institutional) reloadOrgs()
  }, [institutional])

  // auto-select the logged-in user's own campus + building (whoever logs in sees their own)
  useEffect(() => {
    if (!institutional || !user) return
    setForm((f) => ({
      ...f,
      campus_id: f.campus_id || (user.campus_id ? String(user.campus_id) : ''),
      building_id: f.building_id || (user.building_id ? String(user.building_id) : ''),
    }))
  }, [institutional, user?.campus_id, user?.building_id])

  const myOrg = orgs.find((o) => user && o.id === user.organization_id) || orgs[0]
  const campuses = myOrg?.campuses || []
  const buildings = form.campus_id
    ? (campuses.find((c) => String(c.id) === String(form.campus_id))?.buildings || [])
    : campuses.flatMap((c) => c.buildings || [])
  const currentBuilding = buildings.find((b) => String(b.id) === String(form.building_id || user?.building_id)) || null

  const dotIcon = (color) => L.divIcon({
    className: 'act-pin',
    html: `<div style="background:${color};width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  })

  const placePick = (lat, lng) => {
    setForm((f) => ({ ...f, latitude: String(Math.round(lat * 1000000) / 1000000), longitude: String(Math.round(lng * 1000000) / 1000000) }))
    if (pickMarkerRef.current) pickMarkerRef.current.setLatLng([lat, lng])
  }

  const clearPoint = () => {
    setForm((f) => ({ ...f, latitude: '', longitude: '' }))
    if (pickMarkerRef.current) pickMarkerRef.current.remove()
    pickMarkerRef.current = null
  }

  // inline mini-map: grey = building pin (reference), green = THIS activity's point
  useEffect(() => {
    if (!miniDivRef.current || miniMapRef.current) return
    const map = L.map(miniDivRef.current, { scrollWheelZoom: false }).setView([12.9716, 77.5946], 15) // Bangalore
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map)
    map.on('click', (e) => {
      if (!pickMarkerRef.current) {
        pickMarkerRef.current = L.marker(e.latlng, { draggable: true, icon: dotIcon('#16a34a') }).addTo(map)
        pickMarkerRef.current.on('dragend', () => { const p = pickMarkerRef.current.getLatLng(); placePick(p.lat, p.lng) })
      } else {
        pickMarkerRef.current.setLatLng(e.latlng)
      }
      placePick(e.latlng.lat, e.latlng.lng)
    })
    miniMapRef.current = map
    const t = setTimeout(() => map.invalidateSize(), 200)
    return () => { clearTimeout(t); map.remove(); miniMapRef.current = null; pickMarkerRef.current = null; refMarkerRef.current = null }
  }, [institutional])

  // follow the selected building with the grey reference pin
  useEffect(() => {
    const map = miniMapRef.current
    if (!map || !currentBuilding) return
    if (currentBuilding.latitude != null && currentBuilding.longitude != null) {
      const p = [currentBuilding.latitude, currentBuilding.longitude]
      if (!refMarkerRef.current) {
        refMarkerRef.current = L.marker(p, { interactive: false, icon: dotIcon('#2f5940') }).addTo(map)
      } else {
        refMarkerRef.current.setLatLng(p)
      }
      map.setView(p, 16)
    } else if (refMarkerRef.current) {
      refMarkerRef.current.remove()
      refMarkerRef.current = null
    }
  }, [currentBuilding?.id, currentBuilding?.latitude, currentBuilding?.longitude, orgs])

  const submit = async (e) => {
    e.preventDefault()
    setMsg({ error: '', ok: '' })
    if (!form.quantity || Number(form.quantity) <= 0) return setMsg({ error: 'Enter a valid quantity greater than 0.', ok: '' })
    setLoading(true)
    try {
      const payload = { ...form, quantity: Number(form.quantity) }
      payload.latitude = form.latitude === '' ? null : Number(form.latitude)
      payload.longitude = form.longitude === '' ? null : Number(form.longitude)
      if (institutional) {
        payload.campus_id = form.campus_id ? Number(form.campus_id) : null
        payload.building_id = form.building_id ? Number(form.building_id) : null
      } else {
        delete payload.campus_id
        delete payload.building_id
      }
      const res = await api.post('/api/activities', payload)
      setMsg({ error: '', ok: `Saved! Estimated CO₂e: ${res.data.co2e} kg.` })
      if (pickMarkerRef.current) { pickMarkerRef.current.remove(); pickMarkerRef.current = null }
      setForm({ ...form, quantity: '', notes: '', latitude: '', longitude: '' })
    } catch (err) {
      setMsg({ error: friendlyError(err), ok: '' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card hover={false}>
      <h2 className="flex items-center gap-2 text-lg font-extrabold"><Plus size={18} className="text-brand-600" /> Log activity</h2>
      <p className="text-sm text-pine-700 dark:text-pine-100">Manual web entry — every activity is stored as an individual record.</p>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        {msg.error && <div className="sm:col-span-2"><ErrorMessage message={msg.error} /></div>}
        {msg.ok && <div className="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800 sm:col-span-2 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 fade-in">{msg.ok}</div>}
        <Select label="Activity Category" value={form.category} onChange={set('category')}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select label="Scope" value={form.scope} onChange={set('scope')}>
          {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Input label="Quantity" type="number" min="0" step="any" placeholder="e.g. 12.5" value={form.quantity} onChange={set('quantity')} required />
        <Input label="Unit" value={form.unit} onChange={set('unit')} required />
        <Input label="Date" type="date" value={form.date} onChange={set('date')} required />
        {institutional && (
          <>
            <Select label="Campus" value={form.campus_id} onChange={set('campus_id')}>
              <option value="">Assigned campus</option>
              {campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select label="Building" value={form.building_id} onChange={set('building_id')}>
              <option value="">Assigned building</option>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </>
        )}
        <div className="rounded-2xl border border-dashed border-pine-300/70 p-3 sm:col-span-2 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">Activity location <span className="font-semibold text-pine-700 dark:text-pine-100">(tap the map to set)</span></span>
            {form.latitude !== '' && (
              <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-bold text-brand-800 dark:bg-brand-500/15 dark:text-brand-300">
                📍 {Number(form.latitude).toFixed(4)}, {Number(form.longitude).toFixed(4)}
              </span>
            )}
            {form.latitude !== '' && (
              <button type="button" onClick={clearPoint} className="ml-auto rounded-lg px-2.5 py-1 text-xs font-bold text-pine-700 transition-colors hover:bg-pine-100 dark:hover:bg-white/10 dark:text-pine-100">Clear point</button>
            )}
          </div>
          <div ref={miniDivRef} className="z-0 mt-2 h-52 w-full overflow-hidden rounded-xl border border-pine-200 dark:border-white/10" />
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-pine-700 dark:text-pine-100">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" /> This activity — click map to place</span>
            {institutional && currentBuilding && currentBuilding.latitude != null && (
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#2f5940]" /> {currentBuilding.name} building pin</span>
            )}
          </p>
        </div>
        <TextArea label="Notes" rows={2} placeholder="Add a note…" value={form.notes} onChange={set('notes')} className="sm:col-span-2" />
        <div className="sm:col-span-2"><Button type="submit" loading={loading}>Save activity</Button></div>
      </form>
    </Card>
  )
}

export function Activities({ institutional = false }) {
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Activities</h1><p className="text-sm text-pine-700 dark:text-pine-100">Log electricity, fuel, travel, waste and more.</p></div>
      <ActivityForm institutional={institutional} />
      <FactorManager />
    </div>
  )
}

export function FactorManager() {
  const [factors, setFactors] = useState([])
  const [form, setForm] = useState({ category: '', factor_value: '', unit: '', scope: 'Scope 3', source: '', valid_from: '', valid_to: '' })
  const [editId, setEditId] = useState(null)
  const [editVal, setEditVal] = useState('')
  const [editFrom, setEditFrom] = useState('')
  const [editTo, setEditTo] = useState('')
  const [msg, setMsg] = useState({ error: '', ok: '' })
  const load = () => api.get('/api/emission-factors').then((r) => setFactors(r.data)).catch(() => {})
  useEffect(() => { load() }, [])

  const add = async (e) => {
    e.preventDefault()
    setMsg({ error: '', ok: '' })
    try {
      await api.post('/api/emission-factors', { ...form, factor_value: Number(form.factor_value), valid_from: form.valid_from || null, valid_to: form.valid_to || null })
      setMsg({ error: '', ok: `Factor for ${form.category} added.` })
      setForm({ category: '', factor_value: '', unit: '', scope: 'Scope 3', source: '', valid_from: '', valid_to: '' })
      load()
    } catch (err) { setMsg({ error: friendlyError(err), ok: '' }) }
  }

  const saveEdit = async (id) => {
    setMsg({ error: '', ok: '' })
    if (!(Number(editVal) > 0)) return setMsg({ error: 'Enter a valid factor value.', ok: '' })
    if (editFrom && editTo && editTo < editFrom) return setMsg({ error: 'Valid-to must not be before valid-from.', ok: '' })
    try {
      await api.put(`/api/emission-factors/${id}`, { factor_value: Number(editVal), valid_from: editFrom || null, valid_to: editTo || null })
      setEditId(null); setMsg({ error: '', ok: 'Factor updated.' }); load()
    } catch (err) { setMsg({ error: friendlyError(err), ok: '' }) }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this emission factor?')) return
    setMsg({ error: '', ok: '' })
    try { await api.delete(`/api/emission-factors/${id}`); setMsg({ error: '', ok: 'Factor deleted.' }); load() }
    catch (err) { setMsg({ error: friendlyError(err), ok: '' }) }
  }

  return (
    <Card hover={false}>
      <h2 className="flex items-center gap-2 text-lg font-extrabold"><FlaskConical size={18} className="text-brand-600" /> Emission factors</h2>
      <p className="text-sm text-pine-700 dark:text-pine-100">CO₂e = quantity × factor. Values versioned with source and methodology.</p>
      <div className="mt-3"><ErrorMessage message={msg.error} /></div>
      {msg.ok && <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 fade-in">{msg.ok}</div>}
      <div className="mt-3 space-y-2">
        {factors.map((f) => (
          <div key={f.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-pine-200/70 px-3 py-2 text-sm transition-all hover:border-brand-300 hover:shadow-soft dark:border-white/10">
            <span className="font-bold">{f.category}</span>
            <span className="rounded-full bg-pine-50 px-2 py-0.5 text-xs font-semibold text-pine-600 dark:bg-white/5 dark:text-white">{f.scope}</span>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300" title="Validity window">
              {(f.valid_from || f.valid_to) ? `${f.valid_from || '…'} → ${f.valid_to || '…'}` : 'Always valid'}
            </span>
            {editId === f.id ? (
              <span className="flex flex-wrap items-center gap-1.5">
                <input type="number" step="any" min="0" value={editVal} onChange={(e) => setEditVal(e.target.value)} aria-label="Factor value" className="w-24 rounded-lg border border-brand-400 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-brand-500/40 dark:bg-white/5" />
                <input type="date" value={editFrom} onChange={(e) => setEditFrom(e.target.value)} aria-label="Valid from" title="Valid from" className="rounded-lg border border-brand-400 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-brand-500/40 dark:bg-white/5" />
                <input type="date" value={editTo} onChange={(e) => setEditTo(e.target.value)} aria-label="Valid to" title="Valid to" className="rounded-lg border border-brand-400 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-brand-500/40 dark:bg-white/5" />
                <button onClick={() => saveEdit(f.id)} className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-brand-500">Save</button>
                <button onClick={() => setEditId(null)} className="rounded-lg px-2 py-1 text-xs font-bold text-pine-700 hover:bg-pine-100 dark:hover:bg-white/10 dark:text-pine-100">Cancel</button>
              </span>
            ) : (
              <span className="font-extrabold text-brand-700 dark:text-brand-300">{f.factor_value} <span className="text-xs font-semibold text-pine-700 dark:text-pine-100">per {f.unit}</span></span>
            )}
            <span className="hidden text-xs text-pine-700 sm:block dark:text-pine-100">{f.source || ''}</span>
            <span className="ml-auto flex gap-1">
              <button onClick={() => { setEditId(f.id); setEditVal(String(f.factor_value)); setEditFrom(f.valid_from || ''); setEditTo(f.valid_to || ''); setMsg({ error: '', ok: '' }) }} aria-label="Edit factor" className="rounded-lg p-1.5 text-pine-700 transition-all hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-white/10 dark:text-pine-100"><Pencil size={14} /></button>
              <button onClick={() => remove(f.id)} aria-label="Delete factor" className="rounded-lg p-1.5 text-pine-700 transition-all hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:text-pine-100"><Trash2 size={14} /></button>
            </span>
          </div>
        ))}
      </div>
      <form onSubmit={add} className="mt-4 grid gap-2.5 rounded-2xl border border-dashed border-pine-300/70 p-3 sm:grid-cols-2 lg:grid-cols-3 dark:border-white/10">
        <Input label="Category" placeholder="Enter category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required />
        <Input label="Factor value" type="number" min="0" step="any" placeholder="Enter factor" value={form.factor_value} onChange={(e) => setForm({ ...form, factor_value: e.target.value })} required />
        <Input label="Unit" placeholder="Enter unit (e.g. kWh)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} required />
        <Select label="Scope" value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })}>
          {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Input label="Source" placeholder="Enter source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
        <Input label="Valid from" type="date" value={form.valid_from} onChange={(e) => setForm({ ...form, valid_from: e.target.value })} />
        <Input label="Valid to" type="date" value={form.valid_to} onChange={(e) => setForm({ ...form, valid_to: e.target.value })} />
        <div className="flex items-end"><Button type="submit" className="w-full">Add factor</Button></div>
      </form>
    </Card>
  )
}

