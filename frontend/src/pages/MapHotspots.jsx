import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Card } from '../components/Card.jsx'
import { EmptyState } from '../components/Feedback.jsx'
import { Map as MapIcon } from 'lucide-react'
import { CATEGORY_COLORS, colorFor } from '../utils/charts.js'
import api from '../services/api.js'

const MAP_CENTER = [12.9716, 77.5946] // Bangalore

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function buildingPopup(b, rank, total, level) {
  const pill = level === 'High' ? '#dc2626' : level === 'Medium' ? '#f59e0b' : '#16a34a'
  return `<div style="min-width:190px;font-size:13px;line-height:1.5">`
    + `<div style="font-size:15px;font-weight:800">${esc(b.name)}</div>`
    + `<div style="color:#4b5b52;font-size:12px">Rank #${rank} of ${total}</div>`
    + `<div style="margin:6px 0"><span style="display:inline-block;padding:2px 10px;border-radius:9999px;font-size:11px;font-weight:800;color:#fff;background:${pill}">${level}</span></div>`
    + `<div><b>${b.co2e}</b> kgCO2e &nbsp;·&nbsp; <b>${b.share}%</b> of total</div>`
    + `<div style="color:#4b5b52">${b.count} activit${b.count === 1 ? 'y' : 'ies'} logged</div>`
    + `</div>`
}

function activityPopup(a) {
  const calc = a.factor_value != null
    ? `<div style="margin-top:4px">${esc(a.quantity)} ${esc(a.unit)} × ${esc(a.factor_value)} = <b>${esc(a.co2e)} kgCO2e</b></div>`
    : `<div style="margin-top:4px"><b>${esc(a.co2e)} kgCO2e</b></div>`
  return `<div style="min-width:190px;font-size:13px;line-height:1.5">`
    + `<div style="font-size:15px;font-weight:800">${esc(a.category)}</div>`
    + `<div style="color:#4b5b52;font-size:12px">${esc(a.date)} · ${esc(a.scope || '')}</div>`
    + calc
    + (a.factor_source ? `<div style="color:#4b5b52;font-size:12px">Factor source: ${esc(a.factor_source)}</div>` : '')
    + (a.notes ? `<div style="font-size:12px">Note: ${esc(a.notes)}</div>` : '')
    + `</div>`
}

function mapCoords(b, i) {
  if (b.latitude != null && b.longitude != null) return [b.latitude, b.longitude]
  // deterministic fallback spiral until real coordinates are entered
  const ring = Math.floor(i / 8)
  const ang = ((i % 8) / 8) * Math.PI * 2
  const r = 0.0022 + ring * 0.0022
  return [MAP_CENTER[0] + Math.sin(ang) * r, MAP_CENTER[1] + Math.cos(ang) * r]
}

export function MapHotspots() {
  const divRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef({})
  const [buildings, setBuildings] = useState([])
  const [actDots, setActDots] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)

  const loadBuildings = () => {
    setLoading(true)
    Promise.all([api.get('/api/hotspots'), api.get('/api/activities')])
      .then(([h, a]) => {
        setBuildings(h.data.buildings || [])
        setActDots((a.data || []).filter((x) => x.latitude != null && x.longitude != null))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }
  useEffect(() => { loadBuildings() }, [])

  useEffect(() => {
    if (!divRef.current || mapRef.current) return
    const map = L.map(divRef.current).setView(MAP_CENTER, 16)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map)
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const max = Math.max(1, ...buildings.map((b) => b.co2e))
    const lvlOf = (co2e) => (co2e / max > 0.66 ? 'High' : co2e / max > 0.33 ? 'Medium' : 'Low')
    const layers = buildings.map((b, i) => {
      const t = b.co2e / max
      const color = t > 0.66 ? '#dc2626' : t > 0.33 ? '#f59e0b' : '#16a34a'
      const m = L.circleMarker(mapCoords(b, i), { radius: 9 + t * 15, color, weight: 2, fillColor: color, fillOpacity: 0.45 }).addTo(map)
      m.bindPopup(buildingPopup(b, i + 1, buildings.length, lvlOf(b.co2e)), { maxWidth: 280 })
      markerRef.current[b.id] = m
      return m
    })
    // per-activity points picked in the Activities form
    const dots = actDots.map((a) => {
      const m = L.circleMarker([a.latitude, a.longitude], { radius: 6, color: '#ffffff', weight: 2, fillColor: colorFor(CATEGORY_COLORS, a.category), fillOpacity: 0.95 }).addTo(map)
      m.bindPopup(activityPopup(a), { maxWidth: 280 })
      return m
    })
    const all = [...layers, ...dots]
    if (all.length) map.fitBounds(L.featureGroup(all).getBounds().pad(0.3))
    return () => { all.forEach((l) => l.remove()); markerRef.current = {} }
  }, [buildings, actDots])

  const maxCo2e = Math.max(1, ...buildings.map((b) => b.co2e))
  const levelOf = (co2e) => (co2e / maxCo2e > 0.66 ? 'High' : co2e / maxCo2e > 0.33 ? 'Medium' : 'Low')
  const levelStyle = {
    High: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
    Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    Low: 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  }

  const goTo = (b) => {
    const map = mapRef.current
    if (!map) return
    const i = buildings.findIndex((x) => x.id === b.id)
    setSelectedId(b.id)
    map.flyTo(mapCoords(b, i < 0 ? 0 : i), 17, { duration: 1.2 })
    setTimeout(() => markerRef.current[b.id]?.openPopup(), 1250)
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Map Hotspots</h1><p className="text-sm text-pine-700 dark:text-pine-100">Live building emissions — circle size and color scale with CO₂e.</p></div>
      <Card hover={false}>
        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs font-bold">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#16a34a]" /> Low</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#f59e0b]" /> Medium</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#dc2626]" /> High</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-500" /> Activity point</span>
          <span className="ml-auto font-semibold text-pine-700 dark:text-pine-100">Click a circle for details</span>
        </div>
        <div ref={divRef} className="z-0 h-[420px] w-full overflow-hidden rounded-2xl border border-pine-200 dark:border-white/10" />
        {loading && <p className="mt-2 animate-pulse text-sm text-pine-700 dark:text-pine-100">Loading building emissions…</p>}
        {!loading && buildings.length === 0 && (
          <div className="mt-3"><EmptyState icon={MapIcon} title="No buildings to map" hint="Log institutional activities tagged to buildings and they will appear here." /></div>
        )}
        <p className="mt-2 text-[11px] text-pine-700 dark:text-pine-100">Buildings without stored coordinates use a fallback grid — set exact locations on the Organization page.</p>
      </Card>

      {buildings.length > 0 && (
        <Card hover={false}>
          <h3 className="font-bold">Levels table</h3>
          <p className="mb-2 text-xs text-pine-700 dark:text-pine-100">Click a row to fly the map to that building.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-pine-700 dark:text-pine-100">
                  {['Building', 'CO₂e (kg)', 'Share', 'Level'].map((h) => <th key={h} className="border-b border-pine-200 px-3 py-2 dark:border-white/10">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {buildings.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => goTo(b)}
                    className={`cursor-pointer transition-all hover:bg-brand-50/70 hover:shadow-soft dark:hover:bg-white/5 ${selectedId === b.id ? 'bg-brand-50/70 dark:bg-brand-500/10' : ''}`}
                  >
                    <td className="border-b border-pine-100 px-3 py-2.5 font-bold dark:border-white/5">{b.name}</td>
                    <td className="border-b border-pine-100 px-3 py-2.5 font-extrabold text-brand-700 dark:border-white/5 dark:text-brand-300">{b.co2e}</td>
                    <td className="border-b border-pine-100 px-3 py-2.5 text-pine-700 dark:border-white/5 dark:text-pine-100">{b.share}%</td>
                    <td className="border-b border-pine-100 px-3 py-2.5 dark:border-white/5">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${levelStyle[levelOf(b.co2e)]}`}>{levelOf(b.co2e)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

