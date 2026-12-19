import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="chip mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-neu-heading">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-neu-text">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
