import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          'flex h-9 w-full rounded-xl border bg-pine-950/80 px-3 py-1.5 text-sm text-sage-50',
          'placeholder:text-moss-500 transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0',
          'disabled:cursor-not-allowed disabled:bg-pine-900 disabled:text-moss-500',
          hasError
            ? 'border-amber-400 focus-visible:border-amber-400 focus-visible:ring-amber-400/25'
            : 'border-sage-200/20 focus-visible:border-mint-400 focus-visible:ring-mint-400/20',
          className,
        )}
        {...props}
      />
    )
  },
)

Input.displayName = 'Input'
