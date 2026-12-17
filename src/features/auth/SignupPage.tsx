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
import { useAuth } from '../../hooks/useAuth'

const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.'),
  email: z.email('Enter a valid work email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
})

type SignupFormValues = z.infer<typeof signupSchema>

export function SignupPage() {
  const { signUp, resendConfirmation, isConfigured } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const [resendMessage, setResendMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  })

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null)
    setResendMessage(null)
    try {
      const result = await signUp(values.email, values.password, values.fullName)
      if (result.needsEmailConfirmation) {
        setSubmittedEmail(values.email.trim())
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to create account.',
      )
    }
  }

  const handleResend = async () => {
    if (!submittedEmail) return
    setResending(true)
    setServerError(null)
    setResendMessage(null)
    try {
      await resendConfirmation(submittedEmail)
      setResendMessage(
        'Confirmation email re-requested. Check spam or Supabase Auth logs (default projects are rate-limited without custom SMTP).',
      )
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to resend confirmation email.',
      )
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout
      title="Create your ProofDesk account"
      subtitle="Start managing security evidence and questionnaires."
    >
      {submittedEmail ? (
        <div className="space-y-4">
          <Alert tone="success" title="Check your email">
            We sent a confirmation link to <strong>{submittedEmail}</strong>. Once confirmed, sign in to create or join an organization.
          </Alert>
          {serverError && <Alert tone="error">{serverError}</Alert>}
          {resendMessage && <Alert tone="info">{resendMessage}</Alert>}
          <Button
            variant="secondary"
            loading={resending}
            onClick={handleResend}
            className="w-full"
          >
            Resend confirmation email
          </Button>
          <Link
            to="/login"
            className={buttonVariants({ variant: 'secondary', className: 'w-full' })}
          >
            Back to sign in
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
            <Label htmlFor="signup-name">Full name</Label>
            <Input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              hasError={Boolean(errors.fullName)}
              className="mt-1.5"
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="signup-email">Work email</Label>
            <Input
              id="signup-email"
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

          <div>
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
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

          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isConfigured}
            className="w-full"
          >
            Create account
          </Button>

          <p className="pt-2 text-center text-xs text-slate-500">
            Already have an account?{' '}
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
