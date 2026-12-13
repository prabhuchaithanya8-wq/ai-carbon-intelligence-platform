import { Link } from 'react-router-dom'
import { Leaf, Target, Eye, HeartHandshake, ShieldCheck, Recycle, Cpu, ArrowRight } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'

const values = [
  { icon: Recycle, title: 'Sustainability first', desc: 'Every design decision serves one goal — measurable emission reduction for people and campuses.' },
  { icon: ShieldCheck, title: 'Trust & security', desc: 'Hashed passwords, JWT auth, role checks and validated inputs. Your data stays yours.' },
  { icon: Cpu, title: 'AI with purpose', desc: 'No AI theatre — Isolation Forest and gradient boosting solve concrete carbon problems.' },
  { icon: HeartHandshake, title: 'Accessible to all', desc: 'Software-only, no sensors or hardware. If you have a browser, you can start tracking today.' },
]

const stack = ['React', 'Tailwind CSS', 'Recharts', 'FastAPI', 'SQLAlchemy', 'SQLite', 'Pandas', 'NumPy', 'scikit-learn', 'JWT']

export default function About() {
  return (
    <PublicLayout>
      {/* hero */}
      <section className="py-12 text-center lg:py-16">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <Leaf size={13} /> About Us
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            We make carbon <span className="text-gradient">visible, understandable</span> and actionable.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pine-600 dark:text-pine-100">
            The AI-Enabled Personal & Institutional Carbon Intelligence Platform bridges the gap between
            raw activity data and real climate action — for individuals and entire institutions.
          </p>
        </div>
      </section>

      {/* mission / vision */}
      <section className="grid gap-4 pb-12 md:grid-cols-2">
        {[
          { icon: Target, t: 'Our Mission', d: 'Give every person and every campus a clear, trustworthy picture of their carbon footprint — and the AI-guided steps to shrink it.' },
          { icon: Eye, t: 'Our Vision', d: 'A world where carbon decisions are data-driven by default: students, staff and leaders acting on live intelligence, not annual estimates.' },
        ].map((c, i) => (
          <Reveal key={c.t} delay={i * 100}>
            <div className="hover-lift h-full rounded-3xl border border-pine-200/70 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-[#121715]">
              <span className="inline-flex rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-3 text-white shadow-soft"><c.icon size={22} /></span>
              <h2 className="mt-4 text-xl font-extrabold">{c.t}</h2>
              <p className="mt-2 leading-relaxed text-pine-700 dark:text-pine-100">{c.d}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {/* what we built */}
      <section className="pb-12">
        <Reveal>
          <div className="overflow-hidden rounded-3xl border border-brand-200/60 bg-gradient-to-br from-brand-50 via-white to-emerald-50 p-7 sm:p-9 dark:border-brand-500/20 dark:from-brand-500/10 dark:via-transparent dark:to-transparent">
            <h2 className="text-2xl font-extrabold tracking-tight">What the platform does</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                'Manual web-based activity entry across 8 categories',
                'CO₂e engine: quantity × versioned emission factors',
                'Scope 1, 2 and 3 accounting out of the box',
                'Isolation Forest anomaly detection with severity',
                'Electricity forecasting converted to predicted CO₂e',
                'Building / campus hotspots with map visualization',
              ].map((t, i) => (
                <Reveal key={t} delay={i * 60}>
                  <p className="hover-lift flex items-start gap-2.5 rounded-2xl border border-white bg-white/70 p-3.5 text-sm font-medium shadow-sm dark:border-white/10 dark:bg-white/5">
                    <Leaf size={16} className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-400" /> {t}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* values */}
      <section className="pb-12">
        <Reveal>
          <h2 className="text-center text-3xl font-extrabold tracking-tight">Our values</h2>
        </Reveal>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v, i) => (
            <Reveal key={v.title} delay={i * 80}>
              <div className="hover-lift group h-full rounded-2xl border border-pine-200/70 bg-white p-5 text-center shadow-sm dark:border-white/10 dark:bg-[#121715]">
                <span className="mx-auto inline-flex rounded-2xl bg-brand-50 p-3 text-brand-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white dark:bg-brand-500/10 dark:text-brand-400">
                  <v.icon size={22} />
                </span>
                <h3 className="mt-3 font-extrabold">{v.title}</h3>
                <p className="mt-1.5 text-sm text-pine-700 dark:text-pine-100">{v.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* tech */}
      <section className="pb-14">
        <Reveal>
          <div className="rounded-3xl border border-pine-200/70 bg-white p-7 text-center shadow-sm sm:p-9 dark:border-white/10 dark:bg-[#121715]">
            <h2 className="text-2xl font-extrabold tracking-tight">Built on a modern, clean stack</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-pine-700 dark:text-pine-100">No hardware, no IoT complexity — a pure software system with a clean, extensible architecture.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {stack.map((t) => (
                <span key={t} className="cursor-default rounded-full border border-brand-200/70 bg-brand-50/60 px-4 py-1.5 text-xs font-bold text-brand-800 transition-all duration-300 hover:-translate-y-1 hover:bg-brand-600 hover:text-white hover:shadow-soft dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-300">
                  {t}
                </span>
              ))}
            </div>
            <Link to="/contact" className="btn-shine mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-6 py-3 text-sm font-bold text-white shadow-soft transition-all hover:shadow-glow">
              Get in touch <ArrowRight size={15} />
            </Link>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
