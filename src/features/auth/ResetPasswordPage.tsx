import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { buttonVariants } from '../../components/ui/buttonVariants'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../../hooks/useAuth'

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type ResetFormValues = z.infer<typeof resetSchema>

export function ResetPasswordPage() {
  const { updatePassword, session, loading, isConfigured } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [updated, setUpdated] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
  })

  const onSubmit = async (values: ResetFormValues) => {
    setServerError(null)
    try {
      await updatePassword(values.password)
      setUpdated(true)
      setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to update password.',
      )
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your ProofDesk account."
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
          <Spinner />
          <span>Verifying recovery link...</span>
        </div>
      ) : updated ? (
        <Alert tone="success" title="Password updated">
          Redirecting you to your workspace...
        </Alert>
      ) : !session ? (
        <div className="space-y-4">
          <Alert tone="warning" title="Recovery session required">
            Open this page from the password reset link sent to your email.
          </Alert>
          <Link
            to="/forgot-password"
            className={buttonVariants({ variant: 'secondary', className: 'w-full' })}
          >
            Request a new reset link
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
            <Label htmlFor="reset-password">New password</Label>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              hasError={Boolean(errors.password)}
              className="mt-1.5"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="reset-confirm">Confirm new password</Label>
            <Input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              hasError={Boolean(errors.confirmPassword)}
              className="mt-1.5"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isConfigured}
            className="w-full"
          >
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
