import { Link } from 'react-router-dom'
import {
  User, Building2, Zap, Bus, UtensilsCrossed, Plane, Droplets,
  Trash2, Flame, ArrowRight, CheckCircle2,
} from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'

const personalCases = [
  { icon: Zap, title: 'Home electricity tracking', desc: 'Log monthly kWh and watch Scope 2 trends. Spot bill spikes early and link them to habits.' },
  { icon: Bus, title: 'Commute choices', desc: 'Compare personal vehicle, college bus and public transport footprints per kilometre travelled.' },
  { icon: Plane, title: 'Travel footprint', desc: 'Flights, fuel and long trips quantified — plan lower-carbon journeys with real numbers.' },
  { icon: UtensilsCrossed, title: 'Food & lifestyle', desc: 'Meals, waste and water entries reveal the hidden Scope 3 of everyday living.' },
]

const institutionalCases = [
  { icon: Building2, title: 'Campus carbon audit', desc: 'Aggregate activities across organizations, campuses and buildings for a live institutional footprint.' },
  { icon: Flame, title: 'Hotspot hunting', desc: 'Rank buildings by CO₂e, drill into categories and prioritize retrofits where payback is fastest.' },
  { icon: Droplets, title: 'Resource planning', desc: 'Water, waste and electricity patterns per building guide budgets, awareness drives and policy.' },
  { icon: Trash2, title: 'Waste segregation impact', desc: 'Measure how segregation and recycling programs move the needle on campus Scope 3.' },
]

function CaseGrid({ items }) {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      {items.map((c, i) => (
        <Reveal key={c.title} delay={i * 80}>
          <div className="hover-lift group h-full rounded-2xl border border-pine-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#121715]">
            <span className="inline-flex rounded-xl bg-brand-50 p-2.5 text-brand-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white group-hover:shadow-soft dark:bg-brand-500/10 dark:text-brand-400">
              <c.icon size={20} />
            </span>
            <h3 className="mt-3 font-extrabold">{c.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-pine-700 dark:text-pine-100">{c.desc}</p>
          </div>
        </Reveal>
      ))}
    </div>
  )
}

export default function UseCases() {
  return (
    <PublicLayout>
      <section className="py-12 text-center">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            Use Cases
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            One platform, <span className="text-gradient">many carbon stories</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pine-600 dark:text-pine-100">
            See how personal users build better habits and how institutions run data-driven green campuses.
          </p>
        </div>
      </section>

      <section className="pb-12">
        <Reveal>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft"><User size={20} /></span>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">For Personal Users</h2>
              <p className="text-sm text-pine-700 dark:text-pine-100">PERSONAL_USER · Dashboard, Activities, Footprint, AI Insights, Targets, Reports</p>
            </div>
          </div>
        </Reveal>
        <CaseGrid items={personalCases} />
      </section>

      <section className="pb-12">
        <Reveal>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-soft"><Building2 size={20} /></span>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">For Institutional Users</h2>
              <p className="text-sm text-pine-700 dark:text-pine-100">INSTITUTIONAL_USER · Analytics, Hotspots, Map view, Organization hierarchy</p>
            </div>
          </div>
        </Reveal>
        <CaseGrid items={institutionalCases} />
      </section>

      <section className="pb-14">
        <Reveal>
          <div className="rounded-3xl border border-brand-200/60 bg-gradient-to-br from-brand-600 to-emerald-600 p-8 text-white shadow-soft sm:p-10">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">How a typical week looks</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {['Log activities in seconds', 'CO₂e auto-calculated', 'AI flags anomalies', 'Review map & hit targets'].map((t, i) => (
                <div key={t} className="rounded-2xl bg-white/10 p-4 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:bg-white/20">
                  <p className="text-gradient text-lg font-extrabold" style={{ filter: 'brightness(1.6)' }}>0{i + 1}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold"><CheckCircle2 size={14} /> {t}</p>
                </div>
              ))}
            </div>
            <Link to="/register" className="btn-shine mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-brand-700 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
              Start your story <ArrowRight size={15} />
            </Link>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
