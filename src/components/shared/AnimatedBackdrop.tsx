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
        'pointer-events-none overflow-hidden',
        variant === 'dashboard'
          ? 'fixed inset-0 -z-10'
          : 'absolute inset-0 -z-10',
        className,
      )}
      style={{ background: 'var(--neu-canvas)' }}
    >
      <div
        className="neu-aurora-orb absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-30 blur-3xl sm:h-[28rem] sm:w-[28rem]"
        style={{ background: 'rgba(79, 124, 255, 0.32)' }}
      />
      <div
        className="neu-aurora-orb absolute -right-24 -bottom-24 h-80 w-80 rounded-full opacity-25 blur-3xl sm:h-[28rem] sm:w-[28rem]"
        style={{ background: 'rgba(139, 92, 246, 0.28)', animationDelay: '-8s' }}
      />
    </div>
  )
}
