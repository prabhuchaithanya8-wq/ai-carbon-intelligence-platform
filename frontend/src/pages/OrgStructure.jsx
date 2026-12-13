import { useEffect, useState } from 'react'
import { Card } from '../components/Card.jsx'
import { EmptyState } from '../components/Feedback.jsx'
import { Building2, MapPin } from 'lucide-react'
import LocationPicker from '../components/LocationPicker.jsx'
import api from '../services/api.js'

export function OrgStructure() {
  const [orgs, setOrgs] = useState([])
  const [picking, setPicking] = useState(null)
  const load = () => api.get('/api/organizations').then((r) => setOrgs(r.data)).catch(() => {})
  useEffect(() => { load() }, [])

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Organization</h1><p className="text-sm text-pine-700 dark:text-pine-100">Organization → Campus → Building hierarchy. Set exact map locations per building.</p></div>
      <Card hover={false}>
        {orgs.length === 0 ? <EmptyState icon={Building2} title="No institutions yet" hint="Register an institutional user to auto-create the hierarchy." /> :
          orgs.map((o) => (
            <div key={o.id} className="mb-3 rounded-xl border border-pine-200 p-4 dark:border-white/10">
              <p className="font-extrabold text-brand-700 dark:text-brand-300">{o.name}</p>
              {o.campuses.map((c) => (
                <div key={c.id} className="ml-3 mt-2 border-l-2 border-brand-200 pl-3 dark:border-brand-500/30">
                  <p className="font-bold">{c.name}</p>
                  <div className="mt-1.5 space-y-1.5">
                    {c.buildings.map((b) => (
                      <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-pine-50/60 px-3 py-2 text-sm dark:bg-white/5">
                        <span className="font-semibold">{b.name}</span>
                        {b.latitude != null && b.longitude != null ? (
                          <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-800 dark:bg-brand-500/15 dark:text-brand-300">
                            📍 {Number(b.latitude).toFixed(4)}, {Number(b.longitude).toFixed(4)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">No location</span>
                        )}
                        <button
                          onClick={() => setPicking(b)}
                          className="ml-auto flex items-center gap-1 rounded-lg border border-brand-300 px-2.5 py-1 text-xs font-bold text-brand-700 transition-all hover:bg-brand-600 hover:text-white hover:shadow-soft dark:border-brand-500/40 dark:text-brand-300 dark:hover:bg-brand-600 dark:hover:text-white"
                        >
                          <MapPin size={12} /> {b.latitude != null ? 'Move pin' : 'Set location'}
                        </button>
                      </div>
                    ))}
                    {c.buildings.length === 0 && <p className="text-xs text-pine-700 dark:text-pine-100">No buildings</p>}
                  </div>
                </div>
              ))}
            </div>
          ))}
      </Card>

      <LocationPicker open={picking !== null} building={picking} onClose={() => setPicking(null)} onSaved={load} />
    </div>
  )
}
