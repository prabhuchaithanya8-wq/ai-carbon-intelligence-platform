import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Leaf, Menu, X, ArrowRight } from 'lucide-react'
import ThemeToggle from './ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const LINKS = [
  { to: '/', end: true, label: 'Home' },
  { to: '/use-cases', label: 'Use Cases' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
  { to: '/docs', label: 'Docs' },
  { to: '/faq', label: 'FAQ' },
  { to: '/methodology', label: 'Methodology' },
  { to: '/privacy', label: 'Privacy' },
]

export default function PublicNavbar() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const dash = user ? (user.role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal') : null

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/80 backdrop-blur-xl transition-all duration-300 dark:bg-[#0b0f0e]/80 ${
        scrolled ? 'border-brand-200/70 shadow-soft dark:border-brand-500/20' : 'border-pine-200/60 dark:border-white/10'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
            <Leaf size={18} />
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-tight">Carbon Intelligence</span>
            <span className="block text-[11px] font-medium text-brand-600 dark:text-brand-400">AI-Enabled Platform</span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `link-sweep text-sm font-semibold transition-colors hover:text-brand-600 dark:hover:text-brand-400 ${
                  isActive ? 'active text-brand-700 dark:text-brand-300' : 'text-pine-600 dark:text-pine-300'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user && dash ? (
            <Link
              to={dash}
              className="btn-shine hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2 text-sm font-bold text-white shadow-soft transition-all hover:shadow-glow sm:inline-flex"
            >
              Dashboard <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-pine-600 transition-colors hover:bg-brand-50 hover:text-brand-700 sm:block dark:text-white dark:hover:bg-white/10 dark:hover:text-brand-300"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="btn-shine hidden rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2 text-sm font-bold text-white shadow-soft transition-all hover:shadow-glow sm:block"
              >
                Get started
              </Link>
            </>
          )}
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-xl p-2 text-pine-600 transition-colors hover:bg-pine-100 md:hidden dark:text-white dark:hover:bg-white/10"
            aria-label="Menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-pine-200/70 bg-white px-4 py-3 md:hidden fade-in dark:border-white/10 dark:bg-[#0b0f0e]">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                    : 'text-pine-600 hover:bg-pine-100 dark:text-pine-300 dark:hover:bg-white/5'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          {!user && (
            <div className="mt-2 flex gap-2 border-t border-pine-200/70 pt-3 dark:border-white/10">
              <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-xl border border-pine-200 px-3 py-2 text-center text-sm font-bold dark:border-white/10">
                Login
              </Link>
              <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-3 py-2 text-center text-sm font-bold text-white">
                Get started
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  )
}
