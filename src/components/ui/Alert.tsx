import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

type AlertTone = 'info' | 'warning' | 'error' | 'success'

const ALERT_STYLES: Record<AlertTone, string> = {
  info: 'border-amber-300/60 bg-neu-yellow text-neu-heading dark:border-amber-500/30',
  warning: 'border-amber-400/70 bg-neu-yellow text-amber-950 dark:border-amber-500/40 dark:text-amber-100',
  error: 'border-rose-300/80 bg-neu-pink text-rose-950 dark:border-rose-500/40 dark:text-rose-100',
  success: 'border-emerald-300/70 bg-neu-yellow text-emerald-950 dark:border-emerald-500/40 dark:text-emerald-100',
}

const ALERT_ICONS: Record<AlertTone, typeof Info> = {
  info: Info,
  warning: TriangleAlert,
  error: AlertCircle,
  success: CheckCircle2,
}

export interface AlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
  className?: string
}

export function Alert({
  tone = 'info',
  title,
  children,
  className,
}: AlertProps) {
  const Icon = ALERT_ICONS[tone]

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed',
        ALERT_STYLES[tone],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
    </div>
  )
}
