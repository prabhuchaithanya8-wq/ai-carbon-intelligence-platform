import { Link } from 'react-router-dom'
import {
  Leaf, ArrowRight, Sparkles, BarChart3, MapPin, Activity, Target,
  FileText, BrainCircuit, Flame, Zap, Building2, User, CheckCircle2, TrendingDown,
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from 'recharts'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'
import { trendData, CATEGORIES } from '../data/mockData.js'

const stats = [
  { value: '8', label: 'Activity categories tracked' },
  { value: '2', label: 'Roles · Personal & Institutional' },
  { value: '3', label: 'Emission scopes covered' },
  { value: '2', label: 'Trained AI models integrated' },
]

const features = [
  { icon: Activity, title: 'Manual Activity Entry', desc: 'Log electricity, fuel, transport, college bus, water, waste, food and flights — every entry stored as an individual record.' },
  { icon: BarChart3, title: 'Carbon Analytics', desc: 'Daily, weekly and monthly CO₂e trends with category-wise and scope-wise breakdowns on premium Recharts dashboards.' },
  { icon: BrainCircuit, title: 'AI Anomaly Detection', desc: 'Isolation Forest flags abnormal energy and emission patterns with severity scores before they become costly.' },
  { icon: TrendingDown, title: 'AI Forecasting', desc: 'HistGradientBoostingRegressor predicts future electricity use, converted to CO₂e via emission factors.' },
  { icon: Flame, title: 'Hotspot Analysis', desc: 'Pinpoint the highest-emission buildings, campuses and categories — then act where it matters most.' },
  { icon: MapPin, title: 'Map Hotspots', desc: 'Modular map visualization of building emissions using latitude/longitude for campus-wide situational awareness.' },
  { icon: Target, title: 'Targets & Goals', desc: 'Set reduction targets, track progress and stay accountable across personal habits or whole institutions.' },
  { icon: FileText, title: 'Reports', desc: 'Summarize footprint, trends and AI findings into clean reports for stakeholders and compliance.' },
  { icon: Zap, title: 'Emission-Factor Engine', desc: 'CO₂e = quantity × factor, driven by a versioned factor table — no hard-coded constants scattered in code.' },
]

const steps = [
  { n: '01', title: 'Create your account', desc: 'Register as a Personal or Institutional user. Institutions get an Organization → Campus → Building hierarchy automatically.' },
  { n: '02', title: 'Log activities', desc: 'Enter daily activities in seconds. The engine computes CO₂e instantly using verified emission factors.' },
  { n: '03', title: 'Act on AI insights', desc: 'Detect anomalies, forecast demand, find hotspots on the map and track targets to drive emissions down.' },
]

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* ambient light-mode glow */}
      <div className="animate-blob absolute -left-10 -top-10 h-52 w-52 rounded-full bg-brand-300/50 blur-3xl dark:bg-brand-500/20" />
      <div className="animate-blob absolute -bottom-12 -right-8 h-60 w-60 rounded-full bg-emerald-300/50 blur-3xl dark:bg-emerald-500/10" style={{ animationDelay: '2s' }} />
      <div className="animate-blob absolute left-1/3 top-1/2 h-32 w-32 rounded-full bg-teal-200/60 blur-2xl dark:bg-teal-500/10" style={{ animationDelay: '4s' }} />

      {/* glowing dark dashboard panel — pops in light mode */}
      <div className="hover-lift relative overflow-hidden rounded-3xl border border-brand-500/30 bg-[#0b1f14] p-5 text-white shadow-[0_28px_80px_-20px_rgba(22,163,74,0.55)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-300">
              <span className="relative flex h-2 w-2"><span className="ping-dot relative inline-flex h-2 w-2 rounded-full bg-brand-400" /></span>
              Live · Weekly CO₂e
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight">77.4 <span className="text-sm font-semibold text-brand-200/70">kg</span></p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200">
            <TrendingDown size={13} /> −12% vs last week
          </span>
        </div>
        <div className="relative mt-2 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
              <defs>
                <linearGradient id="co2fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4ade80" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#4ade80" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fill: '#86efac', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5f8a6d', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Area type="monotone" dataKey="co2e" stroke="#4ade80" strokeWidth={3} fill="url(#co2fill)" dot={{ fill: '#4ade80', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#bbf7d0' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="relative mt-3 grid grid-cols-3 gap-2 text-center">
          {[['Scope 1', '18%', '−4%'], ['Scope 2', '42%', '−9%'], ['Scope 3', '40%', '−3%']].map(([k, v, d]) => (
            <div key={k} className="rounded-xl border border-white/10 bg-white/5 px-2 py-2 backdrop-blur transition-all duration-300 hover:border-brand-400/40 hover:bg-white/10">
              <p className="text-base font-extrabold text-brand-200">{v}</p>
              <p className="text-[11px] text-brand-100/60">{k} · <span className="font-bold text-brand-300">{d}</span></p>
            </div>
          ))}
        </div>
        <div className="relative mt-3 flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-500/20 to-emerald-400/10 px-3 py-2 text-xs font-bold">
          <span className="text-brand-100">Monthly target · 64% reached</span>
          <span className="text-brand-300">On track ✓</span>
        </div>
      </div>

      {/* floating badges */}
      <div className="animate-floaty absolute -left-3 top-24 flex items-center gap-2 rounded-2xl border-2 border-red-200 bg-white px-3 py-2 text-xs font-extrabold text-pine-900 shadow-[0_12px_30px_-8px_rgba(220,38,38,0.35)] sm:-left-10 dark:border-red-500/40 dark:bg-[#121715] dark:text-white">
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-red-500 text-white">!</span>
        Anomaly · Science Wing
      </div>
      <div className="animate-floaty-slow absolute -right-2 bottom-24 flex items-center gap-2 rounded-2xl border-2 border-brand-300 bg-white px-3 py-2 text-xs font-extrabold text-pine-900 shadow-[0_12px_30px_-8px_rgba(22,163,74,0.45)] sm:-right-8 dark:border-brand-500/40 dark:bg-[#121715] dark:text-white">
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white"><Sparkles size={13} /></span>
        Forecast · 312 kWh
      </div>
    </div>
  )
}

export default function Landing() {
  return (
    <PublicLayout wide>
      {/* ---------- HERO ---------- */}
      <section className="relative grid items-center gap-12 py-12 lg:grid-cols-2 lg:py-20">
        <div className="dot-grid-light pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(75%_75%_at_30%_25%,black,transparent)]" />
        <div className="pointer-events-none absolute -top-6 left-0 h-64 w-64 rounded-full bg-brand-200/40 blur-3xl dark:bg-transparent" />
        <div className="card-enter relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 transition-all hover:shadow-soft dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <Sparkles size={13} /> AI-Enabled Personal & Institutional Carbon Intelligence Platform
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Track, understand & <span className="text-gradient">reduce carbon</span> for people & campuses.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-pine-600 sm:text-lg dark:text-pine-100">
            Manual activity entry, emission-factor-based CO₂e calculation, anomaly detection and
            forecasting — one premium platform for <strong>personal users</strong> and <strong>institutions</strong>.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/register" className="btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-glow">
              Start tracking free <ArrowRight size={16} />
            </Link>
            <Link to="/use-cases" className="rounded-xl border border-pine-300 px-6 py-3.5 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-400 hover:text-brand-700 hover:shadow-soft dark:border-white/15 dark:hover:text-brand-300">
              Explore use cases
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-pine-700 dark:text-pine-100">
            {['No hardware needed', 'JWT-secured', 'Light & dark mode'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-500" /> {t}</span>
            ))}
          </div>
        </div>
        <div className="card-enter relative" style={{ animationDelay: '0.12s' }}>
          <HeroVisual />
        </div>
      </section>

      {/* ---------- MARQUEE ---------- */}
      <div className="overflow-hidden rounded-2xl border border-brand-200/50 bg-white/60 py-3 backdrop-blur dark:border-white/10 dark:bg-white/5">
        <div className="animate-marquee flex w-max gap-8 pr-8">
          {[...CATEGORIES, ...CATEGORIES].map((c, i) => (
            <span key={i} className="flex items-center gap-2 whitespace-nowrap text-sm font-bold text-brand-700/80 dark:text-brand-300/80">
              <Leaf size={14} /> {c}
            </span>
          ))}
        </div>
      </div>

      {/* ---------- STATS ---------- */}
      <section className="grid grid-cols-2 gap-4 py-12 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 80}>
            <div className="hover-lift rounded-2xl border border-pine-200/70 bg-white p-5 text-center shadow-sm dark:border-white/10 dark:bg-[#121715]">
              <p className="text-gradient text-4xl font-extrabold">{s.value}</p>
              <p className="mt-1 text-xs font-semibold text-pine-700 dark:text-pine-100">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {/* ---------- FEATURES ---------- */}
      <section className="py-8">
        <Reveal>
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand-600 dark:text-brand-400">Everything you need</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">A complete carbon toolkit</h2>
            <p className="mx-auto mt-3 max-w-xl text-pine-700 dark:text-pine-100">From first activity entry to AI-powered decisions — designed for individuals and whole institutions.</p>
          </div>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div className="hover-lift group h-full rounded-2xl border border-pine-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#121715]">
                <span className="inline-flex rounded-xl bg-brand-50 p-2.5 text-brand-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white group-hover:shadow-soft dark:bg-brand-500/10 dark:text-brand-400">
                  <f.icon size={20} />
                </span>
                <h3 className="mt-3 font-extrabold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-pine-700 dark:text-pine-100">{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="py-12">
        <Reveal>
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand-600 dark:text-brand-400">Getting started</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Live in three steps</h2>
          </div>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 100}>
              <div className="hover-lift relative h-full overflow-hidden rounded-2xl border border-pine-200/70 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#121715]">
                <span className="pointer-events-none absolute -right-2 -top-4 text-7xl font-extrabold text-brand-100 transition-colors dark:text-brand-500/10">{s.n}</span>
                <p className="text-gradient text-sm font-extrabold">{s.n}</p>
                <h3 className="mt-1 font-extrabold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-pine-700 dark:text-pine-100">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- ROLES ---------- */}
      <section className="py-8">
        <Reveal>
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand-600 dark:text-brand-400">Two roles, one platform</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Built for both worlds</h2>
          </div>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[
            { icon: User, role: 'PERSONAL_USER', title: 'Personal User', desc: 'Your own footprint companion — log daily life activities and watch habits improve.', points: ['Personal dashboard & footprint', 'Activity history & targets', 'AI insights on your patterns'] },
            { icon: Building2, role: 'INSTITUTIONAL_USER', title: 'Institutional User', desc: 'Campus-scale intelligence across organizations, campuses and buildings.', points: ['Building & campus comparison', 'Hotspots + map visualization', 'Organization-wide reports'] },
          ].map((r, i) => (
            <Reveal key={r.role} delay={i * 100}>
              <div className="hover-lift group relative h-full overflow-hidden rounded-3xl border border-brand-200/60 bg-gradient-to-br from-brand-50/80 via-white to-emerald-50/60 p-6 dark:border-brand-500/20 dark:from-brand-500/10 dark:via-transparent dark:to-transparent">
                <div className="gradient-ring absolute inset-x-0 top-0 h-1 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="inline-flex rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-3 text-white shadow-soft transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <r.icon size={22} />
                </span>
                <h3 className="mt-4 text-xl font-extrabold">{r.title}</h3>
                <p className="mt-1 text-sm text-pine-700 dark:text-pine-100">{r.desc}</p>
                <ul className="mt-4 space-y-2">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-sm font-medium"><CheckCircle2 size={15} className="shrink-0 text-brand-500" /> {p}</li>
                  ))}
                </ul>
                <Link to="/register" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 transition-all hover:gap-3 dark:text-brand-300">
                  Join as {r.title} <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- AI ---------- */}
      <section className="py-12">
        <Reveal>
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1a14] via-[#10231a] to-[#0c1a14] p-8 text-white shadow-soft sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-xs font-bold text-brand-300">
                  <BrainCircuit size={13} /> Trained models, ready to serve
                </span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight">AI that watches your carbon while you sleep</h2>
                <p className="mt-3 text-sm leading-relaxed text-pine-300">Models load from versioned <code className="rounded bg-white/10 px-1.5 py-0.5 text-brand-300">.joblib</code> files — never retrained in the backend, always served through clean interfaces.</p>
                <Link to="/register" className="btn-shine mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-emerald-400 px-5 py-3 text-sm font-bold text-[#06251a] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-glow">
                  Try AI insights <ArrowRight size={15} />
                </Link>
              </div>
              <div className="space-y-3">
                {[
                  { t: 'Isolation Forest', d: 'Detects abnormal activity & emission patterns with anomaly scores and severity levels.' },
                  { t: 'HistGradientBoostingRegressor', d: 'Forecasts future electricity consumption, converted into predicted CO₂e via emission factors.' },
                ].map((m, i) => (
                  <div key={m.t} className={`rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-brand-400/40 hover:bg-white/10 ${i === 1 ? 'animate-floaty-slow' : 'animate-floaty'}`}>
                    <p className="font-extrabold text-brand-300">{m.t}</p>
                    <p className="mt-1 text-sm text-pine-300">{m.d}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="pb-14">
        <Reveal>
          <div className="hover-lift rounded-3xl border border-brand-200/60 bg-gradient-to-r from-brand-600 via-brand-500 to-emerald-500 p-8 text-center text-white shadow-soft sm:p-12 dark:border-brand-500/30">
            <Leaf size={32} className="mx-auto animate-floaty" />
            <h2 className="mx-auto mt-3 max-w-xl text-3xl font-extrabold tracking-tight">Ready to make every kilogram count?</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-emerald-50">Join personal users and institutions already tracking smarter. Free to start, no hardware required.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn-shine rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-brand-700 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
                Create free account
              </Link>
              <Link to="/contact" className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/10">
                Talk to us
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
