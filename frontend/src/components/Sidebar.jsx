import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Activity, History, Footprints, Sparkles, Target,
  FileText, User, Building2, Flame, Map, BarChart3, TrendingUp, Calculator, Home,
} from 'lucide-react'

export const PERSONAL_NAV = [
  { to: '/', end: true, label: 'Home', icon: Home },
  { to: '/app/personal', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/personal/activities', label: 'Activities', icon: Activity },
  { to: '/app/personal/history', label: 'History', icon: History },
  { to: '/app/personal/calculation', label: 'Carbon Calculation', icon: Calculator },
  { to: '/app/personal/footprint', label: 'Carbon Footprint', icon: Footprints },
  { to: '/app/personal/map', label: 'Map', icon: Map },
  { to: '/app/personal/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/app/personal/forecast', label: 'Forecast', icon: TrendingUp },
  { to: '/app/personal/targets', label: 'Targets', icon: Target },
  { to: '/app/personal/reports', label: 'Reports', icon: FileText },
  { to: '/app/personal/profile', label: 'Profile', icon: User },
]

export const INSTITUTIONAL_NAV = [
  { to: '/', end: true, label: 'Home', icon: Home },
  { to: '/app/institutional', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/institutional/activities', label: 'Activities', icon: Activity },
  { to: '/app/institutional/history', label: 'History', icon: History },
  { to: '/app/institutional/calculation', label: 'Carbon Calculation', icon: Calculator },
  { to: '/app/institutional/org', label: 'Organization', icon: Building2 },
  { to: '/app/institutional/analytics', label: 'Carbon Analytics', icon: BarChart3 },
  { to: '/app/institutional/hotspots', label: 'Hotspots', icon: Flame },
  { to: '/app/institutional/map', label: 'Map Hotspots', icon: Map },
  { to: '/app/institutional/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/app/institutional/forecast', label: 'Forecast', icon: TrendingUp },
  { to: '/app/institutional/targets', label: 'Targets', icon: Target },
  { to: '/app/institutional/reports', label: 'Reports', icon: FileText },
  { to: '/app/institutional/profile', label: 'Profile', icon: User },
]

export default function Sidebar({ items, mobileOpen, onClose }) {
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-pine-200/70 bg-white pt-16 transition-transform duration-300 dark:border-white/10 dark:bg-[#0d1211] ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:static lg:translate-x-0 lg:pt-0`}>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-soft'
                : 'text-pine-600 hover:bg-brand-50 hover:text-brand-700 dark:text-pine-300 dark:hover:bg-white/5 dark:hover:text-brand-300'}`}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="m-3 rounded-2xl border border-brand-200/60 bg-gradient-to-br from-brand-50 to-emerald-50 p-4 dark:border-brand-500/20 dark:from-brand-500/10 dark:to-transparent">
          <p className="text-xs font-bold text-brand-800 dark:text-brand-300">Live carbon data</p>
          <p className="mt-1 text-[11px] leading-relaxed text-brand-700/80 dark:text-pine-100">Dashboards, AI insights and maps all run on your real records.</p>
        </div>
      </aside>
    </>
  )
}
