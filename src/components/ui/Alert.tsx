import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

type AlertTone = 'info' | 'warning' | 'error' | 'success'

const ALERT_STYLES: Record<AlertTone, string> = {
  info: 'border-sky-200 bg-sky-50/70 text-sky-900',
  warning: 'border-amber-200 bg-amber-50/70 text-amber-900',
  error: 'border-rose-200 bg-rose-50/80 text-rose-900',
  success: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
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
