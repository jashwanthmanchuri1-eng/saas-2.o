import { LockKeyhole } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { AnimatedBackdrop } from '../shared/AnimatedBackdrop'
import { BrandLogo } from '../shared/BrandLogo'
import { BrandWatermark } from '../shared/BrandWatermark'
import { ThemeToggle } from '../shared/ThemeToggle'
import { Alert } from '../ui/Alert'
import { Badge } from '../ui/Badge'

export interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth()

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-clip bg-transparent px-4 py-10 text-neu-text sm:px-6 lg:px-8">
      <AnimatedBackdrop variant="auth" />
      <BrandWatermark variant="auth" />

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
        {/* Left Brand Overview (Laptop / PC) */}
        <div className="hidden space-y-6 lg:col-span-6 lg:block">
          <Link to="/" className="inline-block transition-opacity hover:opacity-90">
            <BrandLogo size="lg" animate="login" />
          </Link>

          <div className="card space-y-4">
            <Badge tone="info">
              <LockKeyhole className="mr-1.5 h-3 w-3" />
              <span>PostgreSQL RLS Isolated</span>
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-neu-heading">
              Answer enterprise security questionnaires with verified proof.
            </h2>
            <p className="text-sm leading-relaxed text-neu-text">
              Centralize internal security policies inside private tenant storage, surface missing-proof gaps, reuse approved answers, and export clean Excel responses.
            </p>
          </div>
        </div>

        {/* Form Card */}
        <div className="w-full lg:col-span-6">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center justify-between lg:hidden">
              <Link to="/">
                <BrandLogo size="sm" animate="login" />
              </Link>
              <Badge tone="info">RLS Isolated</Badge>
            </div>

            <div className="card neu-page-enter">
              <div className="mb-6">
                <h1 className="!text-2xl font-semibold tracking-tight text-neu-heading">
                  {title}
                </h1>
                <p className="mt-1 text-sm text-neu-text">{subtitle}</p>
              </div>

              {!isConfigured && (
                <Alert
                  tone="warning"
                  title="Supabase not configured"
                  className="mb-5"
                >
                  Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in{' '}
                  <code className="font-mono">.env</code> to enable authentication.
                </Alert>
              )}

              <div className="[&_label]:text-neu-heading [&_a]:text-neu-accent [&_a:hover]:underline">
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
