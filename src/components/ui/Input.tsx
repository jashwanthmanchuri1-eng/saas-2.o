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
          'neu-input flex h-10 w-full px-3.5 py-2 text-sm text-neu-heading placeholder:text-neu-text/60',
          'disabled:cursor-not-allowed disabled:opacity-60',
          hasError && 'ring-2 ring-rose-500/70',
          className,
        )}
        {...props}
      />
    )
  },
)

Input.displayName = 'Input'
