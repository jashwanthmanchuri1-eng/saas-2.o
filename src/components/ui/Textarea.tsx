import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'neu-input flex min-h-24 w-full px-3.5 py-2.5 text-sm text-neu-heading',
          'placeholder:text-neu-text/60 transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-60',
          hasError && 'ring-2 ring-rose-500/70',
          className,
        )}
        {...props}
      />
    )
  },
)

Textarea.displayName = 'Textarea'
