import { LockKeyhole } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { AnimatedBackdrop } from '../shared/AnimatedBackdrop'
import { ProofDeskLogo } from '../shared/ProofDeskLogo'
import { Alert } from '../ui/Alert'

export interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth()

  return (
    <div className="relative grid min-h-screen overflow-hidden bg-pine-900 text-sage-50 lg:grid-cols-12">
      <AnimatedBackdrop variant="auth" />

      {/* Left Botanical Sage Showcase Panel */}
      <aside className="relative z-10 hidden flex-col justify-between bg-sage-200 p-10 text-pine-900 lg:col-span-5 lg:flex">
        <Link to="/" className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-80">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-pine-900 text-sage-200">
            <ProofDeskLogo showWordmark={false} tone="mono" size="sm" className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="pd-display block text-lg font-semibold tracking-tight text-pine-900">
              ProofDesk
            </span>
            <span className="pd-mono block text-[9.5px] uppercase tracking-[0.16em] text-pine-700">
              by Khronax
            </span>
          </span>
        </Link>

        <div className="max-w-sm space-y-5">
          <p className="pd-mono text-[11px] font-medium uppercase tracking-[0.16em] text-pine-700">
            Evidence Vault · Khronax
          </p>
          <h2 className="pd-display text-4xl leading-[1.08] font-semibold tracking-tight text-pine-950">
            Calm, verifiable security reviews.
          </h2>
          <p className="text-sm leading-relaxed text-pine-700">
            Keep policies private inside isolated tenant vaults, answer buyer spreadsheets with proof, and approve every line before sharing.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-pine-900/15 pt-5 text-[11px] font-medium text-pine-700">
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole className="h-3.5 w-3.5" />
            <span>PostgreSQL RLS Enforced</span>
          </span>
          <span className="pd-mono uppercase">Pine &amp; Sage</span>
        </div>
      </aside>

      {/* Right Deep Pine Form Column */}
      <main className="relative z-10 flex flex-col items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-sm pd-animate-enter">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <ProofDeskLogo showBrandTag size="sm" />
            </Link>
            <span className="pd-mono rounded-full border border-mint-400/30 bg-mint-500/12 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-mint-400">
              RLS Isolated
            </span>
          </div>

          <div className="mb-6">
            <p className="pd-mono text-[10px] uppercase tracking-[0.16em] text-mint-400">
              Workspace Access
            </p>
            <h1 className="pd-display mt-1.5 text-2xl font-semibold tracking-tight text-sage-50">
              {title}
            </h1>
            <p className="mt-1 text-sm text-moss-400">{subtitle}</p>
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

          <div className="rounded-2xl border border-sage-200/15 bg-pine-800/85 p-6 backdrop-blur-md [&_label]:text-sage-100 [&_a]:text-mint-400 [&_a:hover]:text-sage-200 [&_p.text-slate-500]:text-moss-400 [&_p.text-slate-600]:text-moss-400">
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
