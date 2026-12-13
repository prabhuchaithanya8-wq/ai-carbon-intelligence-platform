import { Leaf, Menu, LogOut, User, ChevronDown, Bell, CheckCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ThemeToggle from './ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { avatarUrl } from '../utils/helpers.js'
import api from '../services/api.js'

const sevDot = {
  high: 'bg-red-500',
  medium: 'bg-amber-500',
  low: 'bg-brand-500',
}

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [alerts, setAlerts] = useState([])
  const navigate = useNavigate()
  const unread = alerts.filter((a) => !a.is_read).length
  const base = user?.role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal'

  const loadAlerts = () => {
    if (!user) return
    api.get('/api/alerts').then((r) => setAlerts(r.data)).catch(() => {})
  }
  useEffect(() => { loadAlerts() }, [user?.id])
  useEffect(() => {
    if (!user) return
    const t = setInterval(loadAlerts, 120000)
    return () => clearInterval(t)
  }, [user?.id])

  const openAlert = async (a) => {
    try { await api.put(`/api/alerts/${a.id}/read`) } catch (e) { /* still navigate */ }
    setAlerts((list) => list.map((x) => (x.id === a.id ? { ...x, is_read: true } : x)))
    setBellOpen(false)
    if (a.link) navigate(`${base}/${a.link}`)
  }

  const markAll = async () => {
    try { await api.put('/api/alerts/read-all') } catch (e) { /* ignore */ }
    setAlerts((list) => list.map((x) => ({ ...x, is_read: true })))
  }
  return (
    <header className="sticky top-0 z-30 border-b border-pine-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0b0f0e]/80">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        {onMenu && (
          <button onClick={onMenu} className="rounded-xl p-2 text-pine-600 hover:bg-pine-100 lg:hidden dark:text-white dark:hover:bg-white/10" aria-label="Menu">
            <Menu size={20} />
          </button>
        )}
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft">
            <Leaf size={18} />
          </span>
          <span className="hidden sm:block">
            <span className="block text-sm font-extrabold tracking-tight text-pine-900 dark:text-white">Carbon Intelligence</span>
            <span className="block text-[11px] font-medium text-brand-600 dark:text-brand-400">AI-Enabled Platform</span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user && (
            <div className="relative">
              <button onClick={() => { setBellOpen((v) => !v); setOpen(false); loadAlerts() }} aria-label="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-pine-200 text-pine-600 transition-all hover:border-brand-300 hover:text-brand-600 hover:shadow-soft dark:border-white/10 dark:text-white dark:hover:text-brand-400">
                <Bell size={17} />
                {unread > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </button>
              {bellOpen && (
                <>
                  <div className="fixed inset-0 z-40 cursor-default" onClick={() => setBellOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-pine-200 bg-white shadow-xl dark:border-white/10 dark:bg-[#121715] card-enter">
                    <div className="flex items-center justify-between border-b border-pine-100 px-4 py-2.5 dark:border-white/10">
                      <p className="text-sm font-extrabold">Notifications {unread > 0 && <span className="text-pine-700 dark:text-pine-100">({unread} new)</span>}</p>
                      {unread > 0 && (
                        <button onClick={markAll} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"><CheckCheck size={13} /> Mark all read</button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto p-1.5">
                      {alerts.length === 0 && <p className="px-3 py-6 text-center text-sm text-pine-700 dark:text-pine-100">You're all caught up — no alerts.</p>}
                      {alerts.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => openAlert(a)}
                          className={`mb-1 flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-brand-50 dark:hover:bg-white/5 ${a.is_read ? 'opacity-60' : ''}`}
                        >
                          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${sevDot[a.severity] || 'bg-brand-500'}`} />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold">{a.title}</span>
                            <span className="block text-xs leading-relaxed text-pine-700 dark:text-pine-100">{a.detail}</span>
                            <span className="block text-[11px] text-pine-600 dark:text-pine-100">{new Date(a.created_at).toLocaleString()}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          {user ? (
            <div className="relative">
              <button onClick={() => { setOpen((v) => !v); setBellOpen(false) }} className="flex items-center gap-2 rounded-xl border border-pine-200 py-1.5 pl-1.5 pr-2.5 text-sm font-semibold transition-all hover:border-brand-300 hover:shadow-soft dark:border-white/10 dark:hover:border-brand-500/40" aria-label="Account menu">
                {avatarUrl(user.avatar_path) ? (
                  <img src={avatarUrl(user.avatar_path)} alt="" className="h-8 w-8 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-extrabold text-white">
                    {user.full_name?.[0]?.toUpperCase()}
                  </span>
                )}
                <span className="max-w-[96px] truncate text-left leading-tight sm:max-w-[150px]">
                  <span className="block truncate text-pine-900 dark:text-white">{user.full_name}</span>
                  <span className="block truncate text-[10px] font-bold uppercase tracking-wide text-brand-600 dark:text-brand-400">{user.role === 'INSTITUTIONAL_USER' ? 'Institutional' : 'Personal'}</span>
                </span>
                <ChevronDown size={15} className={`shrink-0 text-pine-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <>
                  <div className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-pine-200 bg-white shadow-xl dark:border-white/10 dark:bg-[#121715] card-enter">
                    <div className="flex items-center gap-3 border-b border-pine-100 bg-gradient-to-r from-brand-50 to-transparent px-4 py-3 dark:border-white/10 dark:from-brand-500/10 dark:to-transparent">
                      {avatarUrl(user.avatar_path) ? (
                        <img src={avatarUrl(user.avatar_path)} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-base font-extrabold text-white">
                          {user.full_name?.[0]?.toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold">{user.full_name}</p>
                        <p className="truncate text-xs text-pine-700 dark:text-pine-100">{user.email}</p>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <Link to={user.role === 'INSTITUTIONAL_USER' ? '/app/institutional/profile' : '/app/personal/profile'} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-white/5 dark:hover:text-brand-300"><User size={15} /> My Profile</Link>
                      <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-500/10"><LogOut size={15} /> Logout</button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="rounded-xl px-3.5 py-2 text-sm font-semibold text-pine-600 hover:bg-pine-100 dark:text-white dark:hover:bg-white/10">Login</Link>
              <Link to="/register" className="rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:shadow-glow">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
