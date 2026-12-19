import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '../../components/ui/buttonVariants'

const CURRENT_YEAR = new Date().getFullYear()

export function LegalLayout({
  title,
  updatedAt,
  children,
}: {
  title: string
  updatedAt: string
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-slate-900"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-sky-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span>ProofDesk</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Sign in
            </Link>
            <Link to="/signup" className={buttonVariants({ size: 'sm' })}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1 text-xs text-slate-500">Last updated: {updatedAt}</p>
          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            {children}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2 font-medium text-slate-800">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-sky-400">
              <ShieldCheck className="h-3.5 w-3.5" />
            </div>
            <span>© {CURRENT_YEAR} Khronax — ProofDesk</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/terms" className="hover:text-slate-900">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-slate-900">
              Privacy
            </Link>
            <Link to="/refunds" className="hover:text-slate-900">
              Refunds
            </Link>
            <a
              href="mailto:billing@khronax.online"
              className="hover:text-slate-900"
            >
              billing@khronax.online
            </a>
            <Link to="/login" className="hover:text-slate-900">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
