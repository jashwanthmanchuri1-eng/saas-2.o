import { BrandLogo, type BrandLogoProps } from './BrandLogo'

export interface ProofDeskLogoProps {
  showWordmark?: boolean
  showBrandTag?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  animate?: BrandLogoProps['animate']
}

export function ProofDeskLogo({
  showWordmark = true,
  size = 'md',
  className,
  animate = 'nav',
}: ProofDeskLogoProps) {
  return (
    <BrandLogo
      variant={showWordmark ? 'wordmark' : 'icon'}
      size={size}
      animate={animate}
      className={className}
    />
  )
}
