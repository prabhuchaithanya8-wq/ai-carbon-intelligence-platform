import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import { Modal } from './Modal.jsx'
import { Button } from './Button.jsx'
import { ErrorMessage } from './Feedback.jsx'
import api, { friendlyError } from '../services/api.js'

const DEFAULT_CENTER = [12.9716, 77.5946] // Bangalore

/** Click on the map (or drag the pin) to set a building's exact location. */
export default function LocationPicker({ open, building, onClose, onSaved }) {
  const divRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const [pos, setPos] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !building) return
    setError('')
    const start = building.latitude != null && building.longitude != null
      ? [building.latitude, building.longitude]
      : DEFAULT_CENTER
    setPos(start)
    // wait a tick so the modal is laid out before Leaflet measures it
    const t = setTimeout(() => {
      if (!divRef.current || mapRef.current) return
      const map = L.map(divRef.current).setView(start, 16)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map)
      const marker = L.marker(start, { draggable: true }).addTo(map)
      marker.on('dragend', () => { const p = marker.getLatLng(); setPos([p.lat, p.lng]) })
      map.on('click', (e) => { marker.setLatLng(e.latlng); setPos([e.latlng.lat, e.latlng.lng]) })
      mapRef.current = map
      markerRef.current = marker
      setTimeout(() => map.invalidateSize(), 100)
    }, 60)
    return () => {
      clearTimeout(t)
      if (markerRef.current) { markerRef.current.remove(); markerRef.current = null }
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null }
    }
  }, [open, building?.id])

  // keep marker in sync if position set externally (initial only handled above)
  useEffect(() => {
    if (markerRef.current && pos) markerRef.current.setLatLng(pos)
  }, [pos])

  if (!open || !building) return null

  const save = async () => {
    setError('')
    if (!pos) return
    setSaving(true)
    try {
      await api.put(`/api/buildings/${building.id}`, {
        latitude: Math.round(pos[0] * 1000000) / 1000000,
        longitude: Math.round(pos[1] * 1000000) / 1000000,
      })
      onSaved()
      onClose()
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Set location — ${building.name}`}>
      <p className="mb-2 flex items-center gap-1.5 text-sm text-pine-700 dark:text-pine-100">
        <MapPin size={14} className="text-brand-600" /> Click anywhere on the map (or drag the pin) to place this building.
      </p>
      <div ref={divRef} className="z-0 h-[320px] w-full overflow-hidden rounded-2xl border border-pine-200 dark:border-white/10" />
      {pos && (
        <p className="mt-2 rounded-xl bg-pine-50 px-3 py-2 text-center text-sm font-bold text-brand-700 dark:bg-white/5 dark:text-brand-300">
          {pos[0].toFixed(6)}, {pos[1].toFixed(6)}
        </p>
      )}
      <div className="mt-2"><ErrorMessage message={error} /></div>
      <div className="mt-3 flex gap-2">
        <Button onClick={save} loading={saving} className="flex-1">Save location</Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </Modal>
  )
}
