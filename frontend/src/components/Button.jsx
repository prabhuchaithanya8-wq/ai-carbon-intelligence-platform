export function Button({ children, variant = 'primary', loading = false, className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]'
  const styles = {
    primary: 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-soft hover:shadow-glow hover:from-brand-500 hover:to-brand-400',
    secondary: 'bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100 dark:bg-white/5 dark:text-brand-300 dark:border-white/10 dark:hover:bg-white/10',
    ghost: 'text-pine-600 hover:bg-pine-100 dark:text-pine-300 dark:hover:bg-white/10',
    danger: 'bg-red-600 text-white hover:bg-red-500',
  }
  return (
    <button className={`${base} ${styles[variant]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
      {children}
    </button>
  )
}
