import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Leaf, Eye, EyeOff, User, Building2, Check } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import { Input } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyError } from '../services/api.js'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [role, setRole] = useState('PERSONAL_USER')
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm_password: '', organization_name: '', campus_name: '', building_name: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.full_name.trim()) return setError('Full name is required.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setError('Enter a valid email address.')
    if (form.password.length < 6) return setError('Password must be at least 6 characters.')
    if (form.password !== form.confirm_password) return setError('Passwords do not match.')
    if (role === 'INSTITUTIONAL_USER' && (!form.organization_name.trim() || !form.campus_name.trim() || !form.building_name.trim()))
      return setError('Organization, campus and building names are required for institutional users.')
    setLoading(true)
    try {
      const user = await register({ ...form, email: form.email.trim(), role })
      nav(user.role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal', { replace: true })
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }

  const roleCard = (value, Icon, title, desc) => (
    <button
      type="button"
      onClick={() => setRole(value)}
      className={`relative flex-1 rounded-2xl border-2 p-4 text-left transition-all duration-200 ${role === value
        ? 'border-brand-500 bg-brand-50/60 shadow-glow dark:bg-brand-500/10'
        : 'border-pine-200 hover:border-brand-300 dark:border-white/10 dark:hover:border-brand-500/40'}`}
    >
      {role === value && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white"><Check size={13} /></span>}
      <Icon size={22} className={role === value ? 'text-brand-600 dark:text-brand-400' : 'text-pine-400'} />
      <p className="mt-2 text-sm font-extrabold">{title}</p>
      <p className="mt-0.5 text-xs text-pine-700 dark:text-pine-100">{desc}</p>
    </button>
  )

  return (
    <PublicLayout>
      <div className="mx-auto my-10 max-w-2xl rounded-3xl border border-pine-200/70 bg-white p-6 shadow-soft sm:p-8 dark:border-white/10 dark:bg-[#121715] card-enter">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft"><Leaf size={22} /></span>
          <div><h1 className="text-2xl font-extrabold tracking-tight">Create account</h1><p className="text-sm text-pine-700 dark:text-pine-100">Join the carbon intelligence platform.</p></div>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <ErrorMessage message={error} />
          <div>
            <p className="mb-2 text-sm font-bold">Choose your role</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              {roleCard('PERSONAL_USER', User, 'Personal User', 'Track your own footprint')}
              {roleCard('INSTITUTIONAL_USER', Building2, 'Institutional User', 'Campus & building analytics')}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full Name" placeholder="Enter your full name" value={form.full_name} onChange={set('full_name')} required />
            <Input label="Email" type="email" placeholder="Enter your email" value={form.email} onChange={set('email')} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Password</label>
              <div className="relative">
                <input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} placeholder="Enter your password (min. 6 characters)" required
                  className="w-full rounded-xl border border-pine-200 bg-white px-3.5 py-2.5 pr-11 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5" />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-pine-600 hover:text-brand-600 dark:text-pine-100">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </div>
            </div>
            <Input label="Confirm Password" type={show ? 'text' : 'password'} value={form.confirm_password} onChange={set('confirm_password')} placeholder="Confirm your password" required />
          </div>
          {role === 'INSTITUTIONAL_USER' && (
            <div className="grid gap-4 rounded-2xl border border-brand-200/60 bg-brand-50/40 p-4 sm:grid-cols-3 fade-in dark:border-brand-500/20 dark:bg-brand-500/5">
              <Input label="Organization Name" placeholder="Enter organization name" value={form.organization_name} onChange={set('organization_name')} />
              <Input label="Campus Name" placeholder="Enter campus name" value={form.campus_name} onChange={set('campus_name')} />
              <Input label="Building Name" placeholder="Enter building name" value={form.building_name} onChange={set('building_name')} />
            </div>
          )}
          <Button type="submit" loading={loading} className="w-full">Create account</Button>
          <p className="text-center text-sm text-pine-700 dark:text-pine-100">Have an account? <Link to="/login" className="font-bold text-brand-600 hover:underline dark:text-brand-400">Login</Link></p>
        </form>
      </div>
    </PublicLayout>
  )
}
