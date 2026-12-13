export function Card({ children, className = '', hover = true }) {
  return (
    <div className={`rounded-2xl border border-pine-300/70 bg-gradient-to-b from-white to-[#eef6f0] p-5 shadow-[0_2px_12px_-2px_rgba(22,163,74,0.18)] dark:border-white/10 dark:bg-none dark:bg-[#121715] dark:shadow-none ${hover ? 'transition-all duration-300 hover:shadow-soft hover:-translate-y-0.5' : ''} ${className}`}>
      {children}
    </div>
  )
}

export function StatCard({ title, value, sub, icon: Icon, accent = 'text-brand-600 bg-brand-50 dark:bg-brand-500/10 dark:text-brand-400' }) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-pine-700 dark:text-pine-100">{title}</p>
          <p className="mt-1 text-2xl font-bold text-pine-900 dark:text-white">{value}</p>
          {sub && <p className="mt-1 text-xs text-pine-700 dark:text-pine-100">{sub}</p>}
        </div>
        {Icon && <div className={`rounded-xl p-2.5 ${accent}`}><Icon size={20} /></div>}
      </div>
    </Card>
  )
}
