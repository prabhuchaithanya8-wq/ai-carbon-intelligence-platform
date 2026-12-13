import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageCircleQuestion, Search, ArrowRight, Rocket, User, MonitorSmartphone,
  Calculator, Tags, Database, MapPin, BrainCircuit, TrendingUp, Lightbulb,
  Bell, ShieldCheck, Image, Trash2, Target, BadgeCheck,
} from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'

const GROUPS = [
  {
    title: 'Getting started',
    faqs: [
      { Icon: Rocket, q: 'What is this platform?', a: 'A software-only system that turns your daily activities (electricity, travel, food, waste and more) into measured CO₂e, then helps you analyze, predict and reduce emissions — for individuals and institutions.' },
      { Icon: User, q: 'Which role should I pick?', a: 'Personal User if you track your own footprint. Institutional User if you belong to a college/organization and want campus, building and map analytics — registration will ask for organization, campus and building names.' },
      { Icon: MonitorSmartphone, q: 'Do I need any device or sensor?', a: 'No. The platform is 100% software with manual web entry. No IoT, meters, ESP32 or hardware of any kind.' },
      { Icon: BadgeCheck, q: 'Is it free?', a: 'Yes — register and start tracking immediately. No hardware, no fees, no trial limits.' },
    ],
  },
  {
    title: 'Data & calculation',
    faqs: [
      { Icon: Calculator, q: 'How is my CO₂e calculated?', a: 'CO₂e = Activity Quantity × Emission Factor. Example: 50 kWh × 0.82 = 41.0 kgCO₂e. Every record stores the factor value and source so any figure is traceable.' },
      { Icon: Tags, q: 'What are Scope 1, 2 and 3?', a: 'Scope 1 = direct emissions you produce (fuel burning). Scope 2 = energy you buy (electricity). Scope 3 = indirect emissions (travel, food, waste, water, flights). Every activity is tagged with its scope.' },
      { Icon: Database, q: 'Where do emission factors come from?', a: 'From a versioned factor table with source and methodology per category (e.g. CEA grid average for electricity, DEFRA for transport/fuel). Factors carry validity dates, and expired versions are never used silently.' },
      { Icon: MapPin, q: 'How do map pins work?', a: 'Buildings get one true pin each (set on the Organization page or the Activities mini-map). Individual activities can also carry their own tapped point. Map colors are relative to your top emitter.' },
    ],
  },
  {
    title: 'AI features',
    faqs: [
      { Icon: BrainCircuit, q: 'What does the anomaly detector do?', a: 'An Isolation Forest model scores your 22-feature power readings. Low scores mean abnormal patterns — shown as high/medium/low severity with a Why-explanation and a red/green driver graph naming the exact culprit readings.' },
      { Icon: TrendingUp, q: 'How does forecasting work?', a: 'Two ways: the trained HistGradientBoostingRegressor (19 features, manual or sample input) and the history-based Forecast page that projects YOUR logged emissions 1–30 days ahead with an R² honesty score.' },
      { Icon: Lightbulb, q: 'Where do recommendations come from?', a: 'A rule engine reads your emissions, trends, hotspots and targets and returns prioritized actions, each with rationale and expected impact. They unlock after your first prediction run.' },
      { Icon: Bell, q: 'What triggers notifications?', a: 'Overdue targets, targets due within 7 days, >20% weekly emission spikes, high-severity AI scans and completed goals. The navbar bell tracks them live.' },
    ],
  },
  {
    title: 'Account & security',
    faqs: [
      { Icon: ShieldCheck, q: 'Is my data secure?', a: 'Passwords are bcrypt-hashed (never stored readable), sessions use signed JWT tokens, routes are role-protected, and every input is validated server-side.' },
      { Icon: Image, q: 'Where do profile photos go?', a: 'Processed files live on the server disk; the database stores only the file path — never binary blobs. Old photos are deleted when you upload a new one.' },
      { Icon: Trash2, q: 'Can I delete my data?', a: 'Yes — delete any activity, target or factor from its page (with confirmation). Deleting refreshes every dependent number instantly.' },
      { Icon: Target, q: 'How do targets work?', a: 'Set baseline → goal with dates. Progress = (baseline − current) ÷ (baseline − goal), clamped 0–100%. Status flips between active, completed and overdue automatically.' },
    ],
  },
]

export default function Faq() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const query = q.trim().toLowerCase()
  const groups = GROUPS.map((g) => ({
    ...g,
    faqs: g.faqs.filter((f) => !query || f.q.toLowerCase().includes(query) || f.a.toLowerCase().includes(query)),
  })).filter((g) => g.faqs.length > 0)

  return (
    <PublicLayout>
      <section className="py-12 text-center">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <MessageCircleQuestion size={13} /> FAQ
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Questions, <span className="text-gradient">answered</span>
          </h1>
          <div className="relative mx-auto mt-6 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pine-600 dark:text-pine-100" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search questions…"
              className="w-full rounded-2xl border border-pine-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-white/10 dark:bg-white/5"
            />
          </div>
        </div>
      </section>

      {groups.length === 0 && (
        <p className="pb-14 text-center text-sm text-pine-700 dark:text-pine-100">No matches — try different words, or <Link to="/contact" className="font-bold text-brand-600 hover:underline">ask us directly</Link>.</p>
      )}

      {groups.map((g) => (
        <section key={g.title} className="mx-auto max-w-3xl pb-8">
          <Reveal>
            <h2 className="mb-3 text-xl font-extrabold tracking-tight">{g.title}</h2>
            <div className="space-y-2.5">
              {g.faqs.map((f) => {
                const key = g.title + f.q
                const isOpen = open === key
                return (
                  <div key={f.q} className={`hover-lift rounded-2xl border bg-white transition-all dark:bg-[#121715] ${isOpen ? 'border-brand-400 shadow-soft dark:border-brand-500/40' : 'border-pine-200/70 dark:border-white/10'}`}>
                    <button onClick={() => setOpen(isOpen ? null : key)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all ${isOpen ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white' : 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'}`}>
                        <f.Icon size={16} />
                      </span>
                      <span className="flex-1 text-sm font-extrabold">{f.q}</span>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${isOpen ? 'rotate-45 bg-brand-600 text-white' : 'bg-pine-100 text-pine-600 dark:bg-white/10 dark:text-pine-300'}`}>+</span>
                    </button>
                    {isOpen && <p className="px-4 pb-4 pl-[60px] text-sm leading-relaxed text-pine-600 fade-in dark:text-white">{f.a}</p>}
                  </div>
                )
              })}
            </div>
          </Reveal>
        </section>
      ))}

      <section className="pb-14 text-center">
        <Reveal>
          <p className="text-pine-700 dark:text-pine-100">Still stuck?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link to="/contact" className="btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-6 py-3 text-sm font-bold text-white shadow-soft hover:shadow-glow">Contact us <ArrowRight size={15} /></Link>
            <Link to="/docs" className="rounded-xl border border-pine-300 px-6 py-3 text-sm font-bold transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft dark:border-white/15">Read the docs</Link>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
