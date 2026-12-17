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
          'flex h-9 w-full rounded-lg border bg-white px-3 py-1.5 text-sm text-slate-900',
          'placeholder:text-slate-400 transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0',
          'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
          hasError
            ? 'border-rose-300 focus-visible:border-rose-500 focus-visible:ring-rose-500/20'
            : 'border-slate-200 focus-visible:border-slate-400 focus-visible:ring-slate-900/10',
          className,
        )}
        {...props}
      />
    )
  },
)

Input.displayName = 'Input'
