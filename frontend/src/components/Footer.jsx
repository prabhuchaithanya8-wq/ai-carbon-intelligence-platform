import { Link } from 'react-router-dom'
import { Leaf, Mail, MapPin, Phone, Github, Twitter, Linkedin } from 'lucide-react'

const columns = [
  {
    title: 'Platform',
    links: [
      { to: '/', label: 'Home' },
      { to: '/use-cases', label: 'Use Cases' },
      { to: '/about', label: 'About Us' },
      { to: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Roles',
    links: [
      { to: '/register', label: 'Personal User' },
      { to: '/register', label: 'Institutional User' },
      { to: '/login', label: 'Login' },
      { to: '/register', label: 'Create Account' },
    ],
  },
  {
    title: 'Features',
    links: [
      { to: '/use-cases', label: 'Carbon Analytics' },
      { to: '/use-cases', label: 'AI Insights' },
      { to: '/use-cases', label: 'Hotspot Mapping' },
      { to: '/use-cases', label: 'Targets & Reports' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="border-t border-pine-200/70 bg-gradient-to-b from-white to-brand-50/60 dark:border-white/10 dark:from-[#0b0f0e] dark:to-[#0d1512]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="group inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
              <Leaf size={20} />
            </span>
            <span>
              <span className="block max-w-[240px] text-sm font-extrabold leading-snug tracking-tight">AI-Enabled Personal & Institutional Carbon Intelligence Platform</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-pine-700 dark:text-pine-100">
            Track, understand and reduce carbon emissions for individuals and institutions — powered by emission-factor science and AI.
          </p>
          <div className="mt-4 space-y-1.5 text-sm">
            <a href="mailto:prabhuchaithanya8@gmail.com" className="flex items-center gap-2 text-pine-700 transition-colors hover:text-brand-600 dark:text-pine-100 dark:hover:text-brand-400"><Mail size={14} /> prabhuchaithanya8@gmail.com</a>
            <a href="tel:+918123562288" className="flex items-center gap-2 text-pine-700 transition-colors hover:text-brand-600 dark:text-pine-100 dark:hover:text-brand-400"><Phone size={14} /> +91 81235 62288</a>
            <p className="flex items-center gap-2 text-pine-700 dark:text-pine-100"><MapPin size={14} /> Green Campus, India</p>
          </div>
          <div className="mt-4 flex gap-2">
            {[Github, Twitter, Linkedin].map((Icon, i) => (
              <a
                key={i}
                href="#"
                aria-label="Social link"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-pine-200 text-pine-700 transition-all duration-300 hover:-translate-y-1 hover:border-brand-400 hover:text-brand-600 hover:shadow-soft dark:border-white/10 dark:text-pine-100 dark:hover:text-brand-400"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-extrabold uppercase tracking-widest text-pine-600 dark:text-white">{col.title}</p>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="link-sweep text-sm font-medium text-pine-600 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-pine-200/70 dark:border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs text-pine-700 sm:px-6 dark:text-pine-100">
          <p>© 2026 AI-Enabled Personal & Institutional Carbon Intelligence Platform. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

/** Compact footer used inside authenticated dashboards (both roles). */
export function AppFooter() {
  return (
    <footer className="mt-6 flex flex-col items-center justify-between gap-2 rounded-2xl border border-pine-200/70 bg-white px-4 py-3 text-xs text-pine-700 sm:flex-row dark:border-white/10 dark:bg-[#121715] dark:text-pine-100">
      <p className="flex items-center gap-1.5">
        <Leaf size={13} className="text-brand-500" /> Carbon Intelligence
      </p>
      <div className="flex items-center gap-4">
        <Link to="/about" className="transition-colors hover:text-brand-600">About</Link>
        <Link to="/contact" className="transition-colors hover:text-brand-600">Contact</Link>
        <Link to="/use-cases" className="transition-colors hover:text-brand-600">Use Cases</Link>
      </div>
    </footer>
  )
}
