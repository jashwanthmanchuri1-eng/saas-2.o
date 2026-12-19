import { useTheme } from '../../hooks/useTheme'
import { cn } from '../../lib/utils'

export interface BrandLogoProps {
  variant?: 'wordmark' | 'icon'
  size?: 'sm' | 'md' | 'lg'
  surface?: 'auto' | 'dark' | 'light'
  animate?: 'nav' | 'login' | 'none'
  className?: string
}

const WORDMARK_HEIGHT: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 sm:h-9',
  md: 'h-10 sm:h-11',
  lg: 'h-12 sm:h-14',
}

const ICON_SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
}

export function BrandLogo({
  variant = 'wordmark',
  size = 'md',
  surface = 'auto',
  animate = 'nav',
  className,
}: BrandLogoProps) {
  const { theme } = useTheme()
  const isDarkSurface =
    surface === 'dark' || (surface === 'auto' && theme === 'dark')

  const src =
    variant === 'icon'
      ? '/proofdesk-icon.png'
      : isDarkSurface
        ? '/proofdesk-logo.png'
        : '/proofdesk-logo-light.png'

  return (
    <img
      src={src}
      alt="ProofDesk by Khronax"
      draggable={false}
      className={cn(
        'w-auto shrink-0 object-contain select-none',
        variant === 'icon' ? ICON_SIZE[size] : WORDMARK_HEIGHT[size],
        animate === 'nav' &&
          'transition-[filter] duration-200 hover:brightness-110',
        animate === 'login' && 'neu-logo-enter',
        className,
      )}
    />
  )
}
