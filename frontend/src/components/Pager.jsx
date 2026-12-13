/** Shared pager: Prev / numbered pages / Next + "Page X of Y" count. */
export default function Pager({ page, totalPages, total, label = 'records', onChange }) {
  if (!totalPages || totalPages <= 1) return null
  const start = Math.max(0, Math.min(page - 2, totalPages - 5))
  const nums = []
  for (let i = start; i < Math.min(totalPages, start + 5); i++) nums.push(i)
  const btn = 'rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed'
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-semibold text-pine-700 dark:text-pine-100">Page {page + 1} of {totalPages} · {total} {label}</p>
      <div className="flex items-center gap-1">
        <button disabled={page === 0} onClick={() => onChange(page - 1)} className={`${btn} border border-pine-200 hover:border-brand-300 hover:text-brand-700 dark:border-white/10`}>
          ‹ Prev
        </button>
        {nums.map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`${btn} ${n === page ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-soft' : 'border border-pine-200 hover:border-brand-300 hover:text-brand-700 dark:border-white/10'}`}
          >
            {n + 1}
          </button>
        ))}
        <button disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)} className={`${btn} border border-pine-200 hover:border-brand-300 hover:text-brand-700 dark:border-white/10`}>
          Next ›
        </button>
      </div>
    </div>
  )
}
