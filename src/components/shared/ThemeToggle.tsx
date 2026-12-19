import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { cn } from '../../lib/utils'

export interface ThemeToggleProps {
  className?: string
  showLabel?: boolean
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'button !min-h-10 !min-w-10 inline-flex items-center justify-center gap-2 !px-3',
        !showLabel && '!w-10 !p-0',
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-amber-300" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-neu-heading" />
      )}
      {showLabel && (
        <span className="text-xs font-semibold text-neu-heading">
          {isDark ? 'Light mode' : 'Dark mode'}
        </span>
      )}
    </button>
  )
}
