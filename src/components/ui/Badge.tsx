import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-neu-base text-neu-heading shadow-[-2px_-2px_6px_var(--neu-light),2px_2px_6px_var(--neu-dark)]',
  info: 'bg-neu-yellow text-neu-heading shadow-[-2px_-2px_6px_var(--neu-light),2px_2px_6px_var(--neu-dark)]',
  success: 'bg-neu-yellow text-emerald-950 dark:text-emerald-200 shadow-[-2px_-2px_6px_var(--neu-light),2px_2px_6px_var(--neu-dark)]',
  warning: 'bg-neu-pink text-amber-950 dark:text-amber-200 shadow-[-2px_-2px_6px_var(--neu-light),2px_2px_6px_var(--neu-dark)]',
  danger: 'bg-neu-pink text-rose-900 dark:text-rose-200 shadow-[-2px_-2px_6px_var(--neu-light),2px_2px_6px_var(--neu-dark)]',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    />
  )
}
