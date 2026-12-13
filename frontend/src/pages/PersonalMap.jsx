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

/** Personal map: your own geo-tagged activities as category-colored dots. */
export function PersonalMap() {
  const divRef = useRef(null)
  const mapRef = useRef(null)
  const [dots, setDots] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/activities')
      .then((r) => setDots((r.data || []).filter((a) => a.latitude != null && a.longitude != null)))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!divRef.current || mapRef.current) return
    const map = L.map(divRef.current).setView(MAP_CENTER, 12)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map)
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layers = dots.map((a) => {
      const m = L.circleMarker([a.latitude, a.longitude], { radius: 7, color: '#ffffff', weight: 2, fillColor: colorFor(CATEGORY_COLORS, a.category), fillOpacity: 0.95 }).addTo(map)
      m.bindPopup(activityPopup(a), { maxWidth: 280 })
      return m
    })
    if (layers.length) map.fitBounds(L.featureGroup(layers).getBounds().pad(0.3))
    return () => layers.forEach((l) => l.remove())
  }, [dots])

  const cats = [...new Set(dots.map((d) => d.category))]

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Map</h1><p className="text-sm text-pine-700 dark:text-pine-100">Your geo-tagged activities, colored by category.</p></div>
      <Card hover={false}>
        {cats.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-3 text-xs font-bold">
            {cats.map((c) => (
              <span key={c} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colorFor(CATEGORY_COLORS, c) }} /> {c}</span>
            ))}
            <span className="ml-auto font-semibold text-pine-700 dark:text-pine-100">Click a dot for details</span>
          </div>
        )}
        <div ref={divRef} className="z-0 h-[420px] w-full overflow-hidden rounded-2xl border border-pine-200 dark:border-white/10" />
        {loading && <p className="mt-2 animate-pulse text-sm text-pine-700 dark:text-pine-100">Loading your activity pins…</p>}
        {!loading && dots.length === 0 && (
          <div className="mt-3"><EmptyState icon={MapIcon} title="No pins yet" hint="Log an activity and tap the map in the form to drop a point — it will appear here." /></div>
        )}
        <p className="mt-2 text-[11px] text-pine-700 dark:text-pine-100">Tip: set a point on the Activities form map while logging — each dot opens its calculation.</p>
      </Card>
    </div>
  )
}
