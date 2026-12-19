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
          ? 'fixed inset-0 -z-10 bg-pine-900'
          : 'absolute inset-0 bg-pine-900',
        className,
      )}
    >
      {/* Subtle botanical sage dot-matrix texture */}
      <div
        className="pd-dot-matrix absolute inset-0"
        style={
          variant === 'landing'
            ? {
                maskImage:
                  'radial-gradient(ellipse 85% 75% at 50% 25%, #000 30%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 85% 75% at 50% 25%, #000 30%, transparent 100%)',
              }
            : undefined
        }
      />

      {/* Restrained soft canopy glow (sage/pine — no harsh neon) */}
      <div className="absolute -top-36 right-[-6%] h-[28rem] w-[28rem] rounded-full bg-sage-200/[0.08] blur-[100px]" />
      <div className="absolute bottom-[-8rem] left-[8%] h-[24rem] w-[24rem] rounded-full bg-mint-500/[0.06] blur-[110px]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sage-200/35 to-transparent" />
    </div>
  )
}
