import { useEffect, useRef, useState } from 'react'
import { Card } from '../components/Card.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'
import { Save, KeyRound, Eye, EyeOff, User } from 'lucide-react'
import { Input } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { avatarUrl } from '../utils/helpers.js'
import api, { friendlyError } from '../services/api.js'

function resolveNames(orgs, user) {
  let orgName = '', campusName = '', buildingName = ''
  for (const o of orgs) {
    if (o.id === user.organization_id) {
      orgName = o.name
      for (const c of o.campuses) {
        if (c.id === user.campus_id) {
          campusName = c.name
          const b = c.buildings.find((x) => x.id === user.building_id)
          if (b) buildingName = b.name
        }
      }
    }
  }
  return { orgName, campusName, buildingName }
}

export function Profile() {
  const { user, refresh } = useAuth()
  const [form, setForm] = useState(null)
  const [pMsg, setPMsg] = useState({ error: '', ok: '' })
  const [pLoading, setPLoading] = useState(false)
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [pwMsg, setPwMsg] = useState({ error: '', ok: '' })
  const [pwLoading, setPwLoading] = useState(false)
  const [show, setShow] = useState({ cur: false, next: false, conf: false })
  const fileRef = useRef(null)
  const [photoLoading, setPhotoLoading] = useState(false)
  const [photoMsg, setPhotoMsg] = useState('')

  const changePhoto = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setPhotoMsg('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
      setPhotoMsg('Please choose a JPG, PNG or WebP image.')
      e.target.value = ''
      return
    }
    if (f.size > 5 * 1024 * 1024) {
      setPhotoMsg('Image must be under 5 MB.')
      e.target.value = ''
      return
    }
    const fd = new FormData()
    fd.append('file', f)
    setPhotoLoading(true)
    try {
      await api.post('/api/auth/avatar', fd)
      await refresh().catch(() => {})
    } catch (err) {
      setPhotoMsg(friendlyError(err))
    } finally {
      setPhotoLoading(false)
      e.target.value = ''
    }
  }

  useEffect(() => {
    if (!user) return
    setForm({ full_name: user.full_name, organization_name: '', campus_name: '', building_name: '' })
    if (user.role === 'INSTITUTIONAL_USER') {
      api.get('/api/organizations')
        .then((r) => {
          const n = resolveNames(r.data, user)
          setForm((f) => ({ ...f, organization_name: n.orgName, campus_name: n.campusName, building_name: n.buildingName }))
        })
        .catch(() => {})
    }
  }, [user])

  if (!user || !form) return null
  const institutional = user.role === 'INSTITUTIONAL_USER'
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const saveProfile = async (e) => {
    e.preventDefault()
    setPMsg({ error: '', ok: '' })
    if (!form.full_name.trim()) return setPMsg({ error: 'Full name is required.', ok: '' })
    setPLoading(true)
    try {
      const payload = { full_name: form.full_name.trim() }
      if (institutional) {
        payload.organization_name = form.organization_name.trim()
        payload.campus_name = form.campus_name.trim()
        payload.building_name = form.building_name.trim()
      }
      const updated = await api.put('/api/auth/profile', payload).then((r) => r.data)
      await refresh().catch(() => {})
      setPMsg({ error: '', ok: `Profile updated — hello, ${updated.full_name.split(' ')[0]}!` })
    } catch (err) {
      setPMsg({ error: friendlyError(err), ok: '' })
    } finally {
      setPLoading(false)
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setPwMsg({ error: '', ok: '' })
    if (pw.new_password.length < 6) return setPwMsg({ error: 'New password must be at least 6 characters.', ok: '' })
    if (pw.new_password !== pw.confirm_password) return setPwMsg({ error: 'New passwords do not match.', ok: '' })
    setPwLoading(true)
    try {
      const res = await api.put('/api/auth/password', pw)
      setPwMsg({ error: '', ok: res.data.message || 'Password updated successfully.' })
      setPw({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      setPwMsg({ error: friendlyError(err), ok: '' })
    } finally {
      setPwLoading(false)
    }
  }

  const pwField = (key, label, visKey) => (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-pine-700 dark:text-pine-200">{label}</label>
      <div className="relative">
        <input
          type={show[visKey] ? 'text' : 'password'}
          value={pw[key]}
          onChange={(e) => setPw({ ...pw, [key]: e.target.value })}
          placeholder="••••••••"
          required
          className="w-full rounded-xl border border-pine-200 bg-white px-3.5 py-2.5 pr-11 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5"
        />
        <button type="button" onClick={() => setShow({ ...show, [visKey]: !show[visKey] })} className="absolute right-3 top-1/2 -translate-y-1/2 text-pine-600 hover:text-brand-600 dark:text-pine-100" aria-label="Toggle password visibility">
          {show[visKey] ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Profile</h1><p className="text-sm text-pine-700 dark:text-pine-100">Manage your account details and password.</p></div>

      <Card hover={false}>
        <div className="flex flex-wrap items-center gap-4">
          <button onClick={() => fileRef.current?.click()} title="Change profile photo" className="group relative shrink-0">
            {avatarUrl(user.avatar_path) ? (
              <img src={avatarUrl(user.avatar_path)} alt="Profile" className="h-14 w-14 rounded-2xl object-cover shadow-soft" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-xl font-extrabold text-white shadow-soft">{user.full_name?.[0]?.toUpperCase()}</span>
            )}
            <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/45 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
              {photoLoading ? 'Saving…' : 'Change'}
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={changePhoto} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold">{user.full_name}</p>
            <p className="truncate text-sm text-pine-700 dark:text-pine-100">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-gradient-to-r from-brand-600 to-brand-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {institutional ? 'Institutional User' : 'Personal User'}
              </span>
              {institutional && form.organization_name && (
                <span className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
                  {form.organization_name} · {form.campus_name} · {form.building_name}
                </span>
              )}
              {!institutional && (
                <span className="rounded-full border border-pine-200 px-2.5 py-0.5 text-[11px] font-semibold text-pine-700 dark:border-white/10 dark:text-pine-100">
                  Personal account — no institutional linkage
                </span>
              )}
            </div>
          </div>
        </div>
        {photoMsg && <p className="mt-2 text-xs font-semibold text-red-500 fade-in">{photoMsg}</p>}
      </Card>

      <Card hover={false}>
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><Save size={18} className="text-brand-600" /> Update profile</h2>
        <form onSubmit={saveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><ErrorMessage message={pMsg.error} /></div>
          {pMsg.ok && <div className="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800 sm:col-span-2 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 fade-in">{pMsg.ok}</div>}
          <Input label="Full Name" value={form.full_name} onChange={set('full_name')} required />
          <Input label="Email (cannot be changed)" value={user.email} disabled />
          {institutional && (
            <>
              <Input label="Organization Name" value={form.organization_name} onChange={set('organization_name')} />
              <Input label="Campus Name" value={form.campus_name} onChange={set('campus_name')} />
              <Input label="Building Name" value={form.building_name} onChange={set('building_name')} />
            </>
          )}
          <div className="sm:col-span-2"><Button type="submit" loading={pLoading}>Save changes</Button></div>
        </form>
      </Card>

      <Card hover={false}>
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><KeyRound size={18} className="text-brand-600" /> Change password</h2>
        <form onSubmit={changePassword} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><ErrorMessage message={pwMsg.error} /></div>
          {pwMsg.ok && <div className="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800 sm:col-span-2 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 fade-in">{pwMsg.ok}</div>}
          <div className="sm:col-span-2">{pwField('current_password', 'Current Password', 'cur')}</div>
          {pwField('new_password', 'New Password (min. 6 characters)', 'next')}
          {pwField('confirm_password', 'Confirm New Password', 'conf')}
          <div className="sm:col-span-2"><Button type="submit" loading={pwLoading}>Update password</Button></div>
        </form>
      </Card>
    </div>
  )
}

