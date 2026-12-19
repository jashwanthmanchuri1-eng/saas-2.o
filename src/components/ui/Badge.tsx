import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-neu-base text-neu-heading shadow-[-2px_-2px_6px_#ffffff,2px_2px_6px_#d0d0d0]',
  info: 'bg-neu-blue text-neu-heading shadow-[-2px_-2px_6px_#ffffff,2px_2px_6px_#d0d0d0]',
  success: 'bg-neu-blue text-emerald-900 shadow-[-2px_-2px_6px_#ffffff,2px_2px_6px_#d0d0d0]',
  warning: 'bg-neu-pink text-amber-900 shadow-[-2px_-2px_6px_#ffffff,2px_2px_6px_#d0d0d0]',
  danger: 'bg-neu-pink text-rose-800 shadow-[-2px_-2px_6px_#ffffff,2px_2px_6px_#d0d0d0]',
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
