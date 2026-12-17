import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { buttonVariants } from '../../components/ui/buttonVariants'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { useAuth } from '../../hooks/useAuth'

const forgotSchema = z.object({
  email: z.email('Enter a valid work email address.'),
})

type ForgotFormValues = z.infer<typeof forgotSchema>

export function ForgotPasswordPage() {
  const { requestPasswordReset, isConfigured } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
  })

  const onSubmit = async (values: ForgotFormValues) => {
    setServerError(null)
    try {
      await requestPasswordReset(values.email)
      setSent(true)
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to send reset link.',
      )
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we’ll send a password recovery link."
    >
      {sent ? (
        <div className="space-y-4">
          <Alert tone="success" title="Recovery email sent">
            If an account exists for that email, a password reset link has been sent.
          </Alert>
          <Link
            to="/login"
            className={buttonVariants({ variant: 'secondary', className: 'w-full' })}
          >
            Return to sign in
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          {serverError && <Alert tone="error">{serverError}</Alert>}

          <div>
            <Label htmlFor="forgot-email">Work email</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              hasError={Boolean(errors.email)}
              className="mt-1.5"
              {...register('email')}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.email.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isConfigured}
            className="w-full"
          >
            Send reset link
          </Button>

          <p className="pt-2 text-center text-xs text-slate-500">
            Remembered your password?{' '}
            <Link
              to="/login"
              className="font-medium text-slate-900 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  )
}
