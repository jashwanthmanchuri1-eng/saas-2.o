import { cn } from '../../lib/utils'

export interface ProofDeskLogoProps {
  showWordmark?: boolean
  showBrandTag?: boolean
  size?: 'sm' | 'md' | 'lg'
  tone?: 'color' | 'mono'
  className?: string
}

const SIZE_MAP = {
  sm: { icon: 'h-9 w-9', text: 'text-base', tag: 'text-[9px]' },
  md: { icon: 'h-10 w-10', text: 'text-lg', tag: 'text-[9.5px]' },
  lg: { icon: 'h-11 w-11', text: 'text-xl', tag: 'text-[10px]' },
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
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span
        className={cn(
          'inline-grid shrink-0 place-items-center rounded-2xl',
          tone === 'mono' ? 'text-neu-heading' : 'chip',
          styles.icon,
        )}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <rect
            x="11"
            y="10"
            width="42"
            height="44"
            rx="8"
            stroke="#3F3F46"
            strokeWidth="3.2"
          />
          <path
            d="M21 23H43"
            stroke="#52525B"
            strokeOpacity="0.4"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M21.5 36.5L28 43L42.5 27"
            stroke="#7B68EE"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {showWordmark && (
        <span className="leading-tight">
          <span
            className={cn(
              'block font-semibold tracking-tight text-neu-heading',
              styles.text,
            )}
          >
            ProofDesk
          </span>
          {showBrandTag && (
            <span
              className={cn(
                'block font-mono uppercase tracking-[0.14em] text-neu-text',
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
