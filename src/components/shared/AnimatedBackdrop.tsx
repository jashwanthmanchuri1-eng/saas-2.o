import { cn } from '../../lib/utils'

export interface AnimatedBackdropProps {
  variant?: 'landing' | 'auth' | 'dashboard'
  className?: string
}

export function AnimatedBackdrop({
  variant = 'landing',
  className,
}: AnimatedBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none',
        variant === 'dashboard'
          ? 'fixed inset-0 -z-10'
          : 'absolute inset-0 -z-10',
        className,
      )}
      style={{ background: 'var(--neu-canvas)' }}
    />
  )
}
