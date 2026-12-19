import { cn } from '../../lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-sage-200 text-pine-900 border border-sage-200 hover:bg-mint-400 hover:border-mint-400 focus-visible:ring-mint-400 font-semibold',
  secondary:
    'bg-pine-800 text-sage-50 border border-sage-200/20 hover:border-sage-200/45 hover:bg-pine-700 focus-visible:ring-sage-200',
  ghost:
    'bg-transparent text-moss-400 hover:bg-sage-200/10 hover:text-sage-50 focus-visible:ring-sage-200',
  danger:
    'bg-amber-600 text-white border border-amber-500 hover:bg-amber-500 focus-visible:ring-amber-400',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
}

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

/** Shared button class generator for both <Button> and button-styled <Link> elements. */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-150',
    'active:scale-[0.98]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-pine-900',
    'disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  )
}
