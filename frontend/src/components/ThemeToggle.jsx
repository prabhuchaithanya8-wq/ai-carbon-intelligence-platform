import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

export default function ThemeToggle({ className = '' }) {
  const { theme, toggle } = useTheme()
  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-pine-200 bg-white text-pine-600 transition-all hover:border-brand-300 hover:text-brand-600 hover:shadow-soft dark:border-white/10 dark:bg-white/5 dark:text-pine-300 dark:hover:text-brand-400 ${className}`}
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}
