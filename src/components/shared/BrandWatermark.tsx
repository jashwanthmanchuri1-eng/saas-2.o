import { cn } from '../../lib/utils'

export type BrandWatermarkVariant = 'hero' | 'auth' | 'dashboard' | 'footer'

export interface BrandWatermarkProps {
  variant: BrandWatermarkVariant
  className?: string
}

export function BrandWatermark({ variant, className }: BrandWatermarkProps) {
  if (variant === 'hero') {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -top-10 -right-16 z-0 select-none sm:-top-14 sm:-right-12 lg:-right-16',
          className,
        )}
      >
        <div
          className="neu-watermark-glow absolute inset-6 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(79, 124, 255, 0.24) 0%, rgba(139, 92, 246, 0.16) 55%, transparent 75%)',
          }}
        />
        <img
          src="/proofdesk-icon.png"
          alt=""
          draggable={false}
          className="neu-watermark-float relative h-[280px] w-[280px] object-contain opacity-[0.045] sm:h-[420px] sm:w-[420px] lg:h-[540px] lg:w-[540px] lg:opacity-[0.055]"
        />
      </div>
    )
  }

  if (variant === 'auth') {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none',
          className,
        )}
      >
        <div
          className="neu-watermark-glow absolute h-[340px] w-[340px] rounded-full blur-3xl sm:h-[520px] sm:w-[520px]"
          style={{
            background:
              'radial-gradient(circle, rgba(79, 124, 255, 0.26) 0%, rgba(139, 92, 246, 0.18) 52%, transparent 74%)',
          }}
        />
        <img
          src="/proofdesk-icon.png"
          alt=""
          draggable={false}
          className="relative h-[300px] w-[300px] object-contain opacity-[0.045] sm:h-[460px] sm:w-[460px] sm:opacity-[0.06]"
        />
      </div>
    )
  }

  if (variant === 'dashboard') {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -top-4 -right-3 z-0 hidden select-none sm:block',
          className,
        )}
      >
        <img
          src="/proofdesk-icon.png"
          alt=""
          draggable={false}
          className="h-28 w-28 object-contain opacity-[0.03] lg:h-36 lg:w-36 lg:opacity-[0.035]"
        />
      </div>
    )
  }

  // Footer variant: large partially cropped decorative symbol
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute -right-10 -bottom-16 z-0 select-none sm:-right-8 sm:-bottom-20',
        className,
      )}
    >
      <img
        src="/proofdesk-icon.png"
        alt=""
        draggable={false}
        className="h-44 w-44 object-contain opacity-[0.045] sm:h-60 sm:w-60 sm:opacity-[0.055]"
      />
    </div>
  )
}
