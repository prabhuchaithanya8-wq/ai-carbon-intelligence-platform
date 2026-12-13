import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Leaf, Eye, EyeOff } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import { Input } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyError } from '../services/api.js'

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.email || !form.password) { setError('Email and password are required.'); return }
    setLoading(true)
    try {
      const user = await login(form.email.trim(), form.password)
      nav(user.role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal', { replace: true })
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout>
      <div className="mx-auto my-10 grid max-w-4xl gap-0 overflow-hidden rounded-3xl border border-pine-200/70 bg-white shadow-soft md:grid-cols-2 dark:border-white/10 dark:bg-[#121715] card-enter">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-500 p-8 text-white md:flex">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="relative flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 backdrop-blur"><Leaf size={20} /></span>
            <span className="font-extrabold">Carbon Intelligence</span>
          </div>
          <div className="relative">
            <h2 className="text-3xl font-extrabold leading-tight">Welcome back to a greener workflow.</h2>
            <p className="mt-2 text-sm text-emerald-50/90">Log activities, watch CO₂e trends, and let AI flag what matters.</p>
            <div className="mt-5 flex gap-2 text-[11px] font-bold">
              {['CO₂e tracking', 'AI insights', 'Hotspots'].map((t) => (
                <span key={t} className="rounded-full bg-white/15 px-3 py-1 backdrop-blur">{t}</span>
              ))}
            </div>
          </div>
          <p className="relative text-xs text-emerald-50/70">Software-only platform · No hardware required</p>
        </div>
        <form onSubmit={submit} className="p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight">Login</h1>
          <p className="mt-1 text-sm text-pine-700 dark:text-pine-100">Access your carbon dashboard.</p>
          <div className="mt-5 space-y-4">
            <ErrorMessage message={error} />
            <Input label="Email" type="email" placeholder="Enter your email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <div>
              <label className="mb-1.5 block text-sm font-medium">Password</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  className="w-full rounded-xl border border-pine-200 bg-white px-3.5 py-2.5 pr-11 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5 dark:text-pine-100"
                />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-pine-600 hover:text-brand-600 dark:text-pine-100" aria-label="Toggle password">
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <Button type="submit" loading={loading} className="w-full">Login</Button>
            <p className="text-center text-sm text-pine-700 dark:text-pine-100">No account? <Link to="/register" className="font-bold text-brand-600 hover:underline dark:text-brand-400">Register</Link></p>
          </div>
        </form>
      </div>
    </PublicLayout>
  )
}
