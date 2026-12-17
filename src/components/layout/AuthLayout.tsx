import { LockKeyhole, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Alert } from '../ui/Alert'
import { useAuth } from '../../hooks/useAuth'

export interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth()

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-slate-50">
      {/* Left dark-navy brand panel */}
      <aside className="hidden lg:flex flex-col justify-between bg-navy-900 p-10 text-slate-200 border-r border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 border border-sky-400/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            ProofDesk
          </span>
        </div>

        <div className="max-w-md space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-navy-800 px-3 py-1 text-xs text-slate-300">
            <LockKeyhole className="h-3.5 w-3.5 text-sky-400" />
            <span>Evidence-grounded security reviews</span>
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-white leading-tight">
            Answer security questionnaires from your verified evidence.
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Centralize internal policies in private tenant storage, link answers directly to supporting documents, and require explicit human approval before sharing.
          </p>
        </div>

        <p className="text-xs text-slate-500">
          Multi-tenant isolation enforced via PostgreSQL Row Level Security.
        </p>
      </aside>

      {/* Right form panel */}
      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-sky-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold text-slate-900">
              ProofDesk
            </span>
          </div>

          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>

          {!isConfigured && (
            <Alert tone="warning" title="Supabase not configured" className="mb-5">
              Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code className="font-mono">.env</code> to enable authentication.
            </Alert>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
