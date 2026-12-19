import { cn } from '../../lib/utils'

export interface ProofDeskLogoProps {
  showWordmark?: boolean
  showBrandTag?: boolean
  size?: 'sm' | 'md' | 'lg'
  tone?: 'color' | 'mono'
  className?: string
}

const SIZE_MAP = {
  sm: { icon: 'h-7 w-7', text: 'text-base', tag: 'text-[9px]' },
  md: { icon: 'h-8 w-8', text: 'text-lg', tag: 'text-[9.5px]' },
  lg: { icon: 'h-10 w-10', text: 'text-xl', tag: 'text-[10px]' },
} as const

export function ProofDeskLogo({
  showWordmark = true,
  showBrandTag = false,
  size = 'md',
  tone = 'color',
  className,
}: ProofDeskLogoProps) {
  const styles = SIZE_MAP[size]

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {tone === 'mono' ? (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={cn(styles.icon, 'shrink-0')}
        >
          <rect
            x="11"
            y="10"
            width="42"
            height="44"
            rx="8"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M21.5 36.5L28 43L42.5 27"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <img
          src="/logo-icon.svg"
          alt="ProofDesk"
          className={cn(styles.icon, 'shrink-0 rounded-lg')}
        />
      )}

      {showWordmark && (
        <span className="leading-tight">
          <span
            className={cn(
              'pd-display block font-semibold tracking-[-0.02em] text-sage-50',
              styles.text,
            )}
          >
            ProofDesk
          </span>
          {showBrandTag && (
            <span
              className={cn(
                'pd-mono block uppercase tracking-[0.16em] text-moss-400',
                styles.tag,
              )}
            >
              by Khronax
            </span>
          )}
        </span>
      )}
    </span>
  )
}
