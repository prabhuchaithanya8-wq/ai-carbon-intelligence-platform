export function Input({ label, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="mb-1.5 block text-sm font-medium text-pine-700 dark:text-pine-200">{label}</label>}
      <input
        {...props}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-pine-900 placeholder-pine-400 outline-none transition-all duration-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 hover:border-pine-300 dark:bg-white/5 dark:text-pine-100 dark:placeholder-pine-500 dark:border-white/10 dark:hover:border-white/20 ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20' : 'border-pine-200'}`}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="mb-1.5 block text-sm font-medium text-pine-700 dark:text-pine-200">{label}</label>}
      <select
        {...props}
        className={`w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 text-sm font-semibold text-pine-900 outline-none transition-all [color-scheme:light] focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 hover:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white dark:[color-scheme:dark] dark:hover:border-brand-500/50 ${error ? 'border-red-400' : 'border-pine-200'}`}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}

export function TextArea({ label, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="mb-1.5 block text-sm font-medium text-pine-700 dark:text-pine-200">{label}</label>}
      <textarea
        {...props}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-pine-900 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:bg-white/5 dark:text-pine-100 dark:border-white/10 ${error ? 'border-red-400' : 'border-pine-200'}`}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
