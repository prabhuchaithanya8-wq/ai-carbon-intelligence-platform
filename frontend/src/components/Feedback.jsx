export function LoadingSpinner({ size = 36, className = '' }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <span style={{ width: size, height: size }} className="animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, hint }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-pine-300 py-12 text-center dark:border-white/10">
      {Icon && <Icon size={28} className="text-brand-500" />}
      <p className="mt-3 font-semibold text-pine-700 dark:text-pine-200">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-pine-700 dark:text-pine-100">{hint}</p>}
    </div>
  )
}

export function ErrorMessage({ message }) {
  if (!message) return null
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 fade-in">
      {message}
    </div>
  )
}
