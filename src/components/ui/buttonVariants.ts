import { cn } from '../../lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'button button--primary text-neu-heading',
  secondary: 'button text-neu-heading',
  ghost:
    'rounded-full bg-transparent text-neu-text hover:bg-neu-light/50 hover:text-neu-heading transition-colors',
  danger:
    'button text-rose-800 dark:text-rose-300',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: '!min-h-9 !min-w-0 !px-3.5 !py-1.5 !text-xs gap-1.5',
  md: '!min-h-11 !px-5 !py-2.5 !text-sm gap-2',
  lg: 'gap-2',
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
    'inline-flex items-center justify-center font-semibold',
    'disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  )
}
