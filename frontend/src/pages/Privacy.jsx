import { Link } from 'react-router-dom'
import { ShieldCheck, Database, KeyRound, MapPin, Trash2, Eye, ArrowRight } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'

const SECTIONS = [
  { Icon: Database, title: 'What we store', body: 'Your account (name, email, role), your activity records (category, quantity, unit, date, scope, notes, optional map point), your targets, your AI run history, your alerts and your notification reads. Profile photos are stored as files on the server — the database keeps only the file path, never image bytes.' },
  { Icon: KeyRound, title: 'Passwords & sessions', body: 'Passwords are hashed with bcrypt and can never be read back — not even by us. Login issues a signed JWT token stored in your browser; logging out discards it. Wrong passwords simply never match.' },
  { Icon: MapPin, title: 'Locations', body: 'Map points you tap are stored as plain latitude/longitude numbers on your own records or buildings. They are shown only inside your account’s maps and popups — never published anywhere.' },
  { Icon: Eye, title: 'What we never do', body: 'No advertising trackers, no data selling, no sensor surveillance, no third-party analytics. The landing demo chart is static marketing, not your data. There is nothing to opt out of because nothing extra is collected.' },
  { Icon: Trash2, title: 'Your control', body: 'Edit or delete any activity, target, factor or alert from its page (delete always confirms first). Deleting refreshes every dependent total instantly. To remove your whole account and data, contact us and we will wipe it.' },
  { Icon: ShieldCheck, title: 'Security practices', body: 'Role checks on every protected endpoint, ownership checks on every record (you can only touch your own), strict input validation with clear errors, and server errors that never leak internals.' },
]

export default function Privacy() {
  return (
    <PublicLayout>
      <section className="py-12 text-center">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <ShieldCheck size={13} /> Privacy Policy
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Your data stays <span className="text-gradient">yours</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pine-600 dark:text-pine-100">
            Plain-language policy: what we keep, why we keep it, and how you stay in control. Last updated September 2026.
          </p>
        </div>
      </section>

      <section className="grid gap-4 pb-6 md:grid-cols-2">
        {SECTIONS.map((s, i) => (
          <Reveal key={s.title} delay={(i % 2) * 80}>
            <div className="hover-lift h-full rounded-3xl border border-pine-200/70 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#121715]">
              <span className="inline-flex rounded-2xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                <s.Icon size={20} />
              </span>
              <h2 className="mt-3 font-extrabold">{s.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-pine-600 dark:text-white">{s.body}</p>
            </div>
          </Reveal>
        ))}
      </section>

      <section className="pb-14 text-center">
        <Reveal>
          <p className="text-pine-700 dark:text-pine-100">Questions about your data?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link to="/contact" className="btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-6 py-3 text-sm font-bold text-white shadow-soft hover:shadow-glow">Contact us <ArrowRight size={15} /></Link>
            <Link to="/faq" className="rounded-xl border border-pine-300 px-6 py-3 text-sm font-bold transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft dark:border-white/15">Read FAQ</Link>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
