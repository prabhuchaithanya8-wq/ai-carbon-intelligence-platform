import { Link } from 'react-router-dom'
import { FlaskConical, ArrowRight, Scale, Factory, BrainCircuit, ShieldCheck, GitBranch } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'

const FACTORS = [
  ['Electricity', '0.82', 'kWh', 'Scope 2', 'CEA India grid average'],
  ['Fuel', '2.31', 'litre', 'Scope 1', 'DEFRA petrol'],
  ['Transportation', '0.21', 'km', 'Scope 3', 'DEFRA average car'],
  ['College Bus', '0.10', 'km', 'Scope 3', 'DEFRA bus'],
  ['Water', '0.0003', 'litre', 'Scope 3', 'DEFRA water supply'],
  ['Waste', '0.50', 'kg', 'Scope 3', 'EPA waste average'],
  ['Food', '2.50', 'meal', 'Scope 3', 'Poore & Nemecek average'],
  ['Flights', '0.25', 'km', 'Scope 3', 'DEFRA short-haul'],
]

const SCOPES = [
  ['Scope 1 — Direct', 'Emissions you physically produce: burning fuel in vehicles, generators, gas stoves.', 'Fuel'],
  ['Scope 2 — Energy', 'Emissions from energy you purchase: grid electricity, heating/cooling.', 'Electricity'],
  ['Scope 3 — Indirect', 'Everything else in your value chain: travel, food, waste, water, flights, buses.', 'Transportation, Food, Waste, Water, Flights, College Bus'],
]

const STEPS = [
  ['01', 'Log', 'Record quantity + unit + date + scope (+ campus/building/place for institutions).'],
  ['02', 'Validate', 'Category exists, unit matches, no duplicates, sane ranges — rejects explain exactly why.'],
  ['03', 'Calculate', 'CO₂e = quantity × the factor version valid on that date, with source stored.'],
  ['04', 'Aggregate', 'Totals, category/scope splits, building ranks, 7D–1Y trends.'],
  ['05', 'Intelligence', 'Anomaly scores, forecasts, recommendations with Why-text and driver graphs.'],
  ['06', 'Act', 'Targets, alerts, reports — then log again and watch the loop close.'],
]

export default function Methodology() {
  return (
    <PublicLayout wide>
      <section className="py-12 text-center">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <FlaskConical size={13} /> Methodology
          </span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            The <span className="text-gradient">science</span> behind every kilogram
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pine-600 dark:text-pine-100">
            No black boxes: the formula, the scopes, the exact factors and how the AI reasons — all public.
          </p>
        </div>
      </section>

      <section className="pb-10">
        <Reveal>
          <div className="mx-auto max-w-3xl rounded-3xl bg-gradient-to-br from-[#0c1a14] via-[#10231a] to-[#0c1a14] p-8 text-center text-white shadow-soft sm:p-10">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand-300">Core formula</p>
            <p className="mt-3 text-2xl font-extrabold sm:text-3xl">CO₂e = Activity Quantity × Emission Factor</p>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-pine-200/80">Example: 50 kWh of electricity × 0.82 kg/kWh = <strong className="text-white">41.0 kgCO₂e</strong>. Every stored record keeps the quantity, the factor value, its source and scope — so any number on any page traces back to this multiplication.</p>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-5xl pb-10">
        <Reveal>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"><Scale size={22} className="text-brand-600" /> The three scopes</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {SCOPES.map(([t, d, ex]) => (
              <div key={t} className="hover-lift rounded-2xl border border-pine-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#121715]">
                <p className="font-extrabold text-brand-700 dark:text-brand-300">{t}</p>
                <p className="mt-2 text-sm leading-relaxed text-pine-600 dark:text-white">{d}</p>
                <p className="mt-3 rounded-xl bg-pine-50 px-3 py-2 text-xs font-semibold text-pine-600 dark:bg-white/5 dark:text-white">Categories: {ex}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-5xl pb-10">
        <Reveal>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"><Factory size={22} className="text-brand-600" /> Live emission factors</h2>
          <p className="mt-1 text-sm text-pine-700 dark:text-pine-100">The exact defaults seeded in the database — editable any time on the Activities page, with validity windows.</p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-pine-200/70 dark:border-white/10">
            <table className="w-full min-w-[640px] bg-white text-sm dark:bg-[#121715]">
              <thead><tr className="text-left text-xs uppercase text-pine-700 dark:text-pine-100">
                {['Category', 'Factor', 'Unit', 'Scope', 'Source'].map((h) => <th key={h} className="border-b border-pine-200 px-4 py-3 dark:border-white/10">{h}</th>)}
              </tr></thead>
              <tbody>
                {FACTORS.map(([c, v, u, s, src]) => (
                  <tr key={c} className="transition-colors hover:bg-brand-50/60 dark:hover:bg-white/5">
                    <td className="border-b border-pine-100 px-4 py-2.5 font-bold dark:border-white/5">{c}</td>
                    <td className="border-b border-pine-100 px-4 py-2.5 font-extrabold text-brand-700 dark:border-white/5 dark:text-brand-300">{v}</td>
                    <td className="border-b border-pine-100 px-4 py-2.5 dark:border-white/5">{u}</td>
                    <td className="border-b border-pine-100 px-4 py-2.5 dark:border-white/5">{s}</td>
                    <td className="border-b border-pine-100 px-4 py-2.5 text-pine-700 dark:border-white/5 dark:text-pine-100">{src}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-5xl pb-10">
        <Reveal>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"><BrainCircuit size={22} className="text-brand-600" /> How the AI reasons</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              ['Isolation Forest', 'Scores 22-feature power readings. Occlusion attribution re-runs the model per feature to name the exact drivers, drawn as red/green bars. Severity: < −0.05 high, < 0 medium, else low.'],
              ['HistGradientBoosting', 'Predicts next-day electricity from 19 calendar + lag features, converted to CO₂e. Same attribution method explains each forecast in units.'],
              ['Rules + trends', 'Recommendations rank your hotspots, week deltas and target states with rationale. History projection fits your own daily trend (R² shown honestly).'],
            ].map(([t, d]) => (
              <div key={t} className="hover-lift rounded-2xl border border-pine-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#121715]">
                <p className="font-extrabold">{t}</p>
                <p className="mt-2 text-sm leading-relaxed text-pine-600 dark:text-white">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-5xl pb-10">
        <Reveal>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"><GitBranch size={22} className="text-brand-600" /> Data pipeline</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([n, t, d]) => (
              <div key={n} className="hover-lift relative overflow-hidden rounded-2xl border border-pine-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#121715]">
                <span className="pointer-events-none absolute -right-1 -top-3 text-6xl font-extrabold text-brand-100 dark:text-brand-500/10">{n}</span>
                <p className="text-gradient text-sm font-extrabold">{n}</p>
                <p className="font-extrabold">{t}</p>
                <p className="mt-1 text-sm text-pine-600 dark:text-white">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-5xl pb-14">
        <Reveal>
          <div className="rounded-3xl border border-pine-200/70 bg-white p-6 text-center shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#121715]">
            <p className="flex items-center justify-center gap-2 font-extrabold"><ShieldCheck size={18} className="text-brand-600" /> Software-only, auditable by design</p>
            <p className="mx-auto mt-2 max-w-xl text-sm text-pine-700 dark:text-pine-100">No sensors, no hidden models, no black boxes. Every figure traces to a logged quantity × a visible factor, and every AI output ships with its evidence.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link to="/faq" className="rounded-xl border border-pine-300 px-5 py-2.5 text-sm font-bold transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft dark:border-white/15">Read FAQ</Link>
              <Link to="/register" className="btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-soft hover:shadow-glow">Try it live <ArrowRight size={15} /></Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
