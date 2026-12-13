/** Shared range presets: 7D / 30D / 90D / 1Y / All time. */
export const PERIODS = [
  { key: '7d', label: '7D', days: 7 },
  { key: '30d', label: '30D', days: 30 },
  { key: '90d', label: '90D', days: 90 },
  { key: '1y', label: '1Y', days: 365 },
  { key: 'all', label: 'All', days: 0 },
]

export function periodCutoff(days) {
  if (!days) return null
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - (days - 1))
  return d.getTime()
}

export default function PeriodSelector({ value, onChange }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-pine-200 bg-white p-1 shadow-[0_1px_3px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-[#121715]">
      {PERIODS.map((p) => {
        const active = value === p.key
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => onChange(p.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all duration-200 ${
              active
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-soft'
                : 'text-pine-500 hover:bg-brand-50 hover:text-brand-700 dark:text-pine-300 dark:hover:bg-white/10'
            }`}
          >
            {p.label}
          </button>
        )
      })}
    </div>
  )
}
