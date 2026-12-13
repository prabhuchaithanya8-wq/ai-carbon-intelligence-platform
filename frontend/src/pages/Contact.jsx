import { useState } from 'react'
import { Mail, MapPin, Clock, Send, CheckCircle2, MessageSquare, Cpu, UserCheck, Leaf, ShieldCheck, BrainCircuit } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'
import { Input, TextArea } from '../components/Input.jsx'
import { Button } from '../components/Button.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'

const info = [
  { icon: Mail, title: 'Email us', lines: ['prabhuchaithanya8@gmail.com', '+91 81235 62288'] },
  { icon: MapPin, title: 'Visit us', lines: ['Green Campus, Innovation Block', 'India'] },
  { icon: Clock, title: 'Office hours', lines: ['Mon – Fri · 9:00 – 18:00', 'We reply within 24 hours'] },
]

const faqs = [
  { icon: Cpu, q: 'Do I need any hardware or sensors?', a: 'No. The platform is 100% software — manual web entry is the primary workflow. No IoT, meters or ESP32 required.' },
  { icon: UserCheck, q: 'Which role should I choose?', a: 'Pick Personal User for your own footprint, or Institutional User if you manage an organization, campus or building.' },
  { icon: Leaf, q: 'How is CO₂e calculated?', a: 'Every activity uses CO₂e = quantity × emission factor, drawn from a versioned emission-factor table with source and methodology.' },
  { icon: ShieldCheck, q: 'Is my data secure?', a: 'Yes. Passwords are hashed with bcrypt, sessions use JWT tokens, routes are role-protected, and every input is validated. We never expose server details in error messages.' },
  { icon: BrainCircuit, q: 'How do the AI insights work?', a: 'An Isolation Forest flags abnormal energy patterns with severity scores, while a HistGradientBoostingRegressor forecasts electricity use. Both load from trained files — nothing is retrained in the backend.' },
]

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('Please tell us your name.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setError('Enter a valid email address.')
    if (!form.message.trim()) return setError('Please write a message.')
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setSent(true)
    }, 900)
  }

  return (
    <PublicLayout>
      <section className="py-12 text-center">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <MessageSquare size={13} /> Contact
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Let's talk <span className="text-gradient">carbon</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pine-600 dark:text-pine-100">
            Questions about roles, emission factors, AI models or onboarding your institution? We'd love to hear from you.
          </p>
        </div>
      </section>

      <section className="grid gap-4 pb-12 sm:grid-cols-3">
        {info.map((c, i) => (
          <Reveal key={c.title} delay={i * 90}>
            <div className="hover-lift h-full rounded-2xl border border-pine-200/70 bg-white p-5 text-center shadow-sm dark:border-white/10 dark:bg-[#121715]">
              <span className="mx-auto inline-flex rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-3 text-white shadow-soft"><c.icon size={20} /></span>
              <h3 className="mt-3 font-extrabold">{c.title}</h3>
              {c.lines.map((l) => (
                <p key={l} className="mt-1 text-sm text-pine-700 transition-colors hover:text-brand-600 dark:text-pine-100">{l}</p>
              ))}
            </div>
          </Reveal>
        ))}
      </section>

      <section className="grid gap-4 pb-12 lg:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <div className="hover-lift h-full rounded-3xl border border-pine-200/70 bg-white p-6 shadow-soft sm:p-8 dark:border-white/10 dark:bg-[#121715]">
            {sent ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center fade-in">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  <CheckCircle2 size={28} />
                </span>
                <h2 className="mt-4 text-xl font-extrabold">Message sent!</h2>
                <p className="mt-1 max-w-sm text-sm text-pine-700 dark:text-pine-100">Thanks {form.name.split(' ')[0] || 'there'} — we'll get back to you within 24 hours.</p>
                <button onClick={() => { setSent(false); setForm({ name: '', email: '', subject: '', message: '' }) }} className="mt-4 text-sm font-bold text-brand-600 hover:underline">
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <h2 className="flex items-center gap-2 text-xl font-extrabold"><Send size={19} className="text-brand-600" /> Send a message</h2>
                <ErrorMessage message={error} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Your Name" placeholder="Enter your name" value={form.name} onChange={set('name')} />
                  <Input label="Email" type="email" placeholder="Enter your email" value={form.email} onChange={set('email')} />
                </div>
                <Input label="Subject" placeholder="Enter the subject" value={form.subject} onChange={set('subject')} />
                <TextArea label="Message" rows={4} placeholder="Enter your message…" value={form.message} onChange={set('message')} />
                <Button type="submit" loading={loading} className="btn-shine w-full sm:w-auto">Send message</Button>
              </form>
            )}
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="h-full rounded-3xl border border-brand-200/60 bg-gradient-to-br from-brand-50 via-white to-emerald-50 p-6 sm:p-8 dark:border-brand-500/20 dark:from-brand-500/10 dark:via-transparent dark:to-transparent">
            <h2 className="text-xl font-extrabold">Quick answers</h2>
            <div className="mt-4 space-y-3">
              {faqs.map((f) => (
                <details key={f.q} className="group rounded-2xl border border-pine-200/80 bg-white/80 transition-all duration-300 hover:border-brand-300 hover:shadow-soft open:border-brand-300 open:shadow-soft dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500/40">
                  <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 text-sm font-bold transition-colors group-hover:text-brand-700 dark:group-hover:text-brand-300">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-all duration-300 group-open:bg-gradient-to-br group-open:from-brand-500 group-open:to-brand-700 group-open:text-white dark:bg-brand-500/10 dark:text-brand-400">
                      <f.icon size={16} />
                    </span>
                    {f.q}
                    <span className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine-100 text-base font-bold leading-none text-pine-700 transition-all duration-300 group-open:rotate-45 group-open:bg-brand-600 group-open:text-white dark:bg-white/10 dark:text-pine-100">+</span>
                  </summary>
                  <p className="px-4 pb-4 text-sm leading-relaxed text-pine-700 dark:text-pine-100">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
