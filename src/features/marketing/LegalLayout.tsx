import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatedBackdrop } from '../../components/shared/AnimatedBackdrop'
import { ProofDeskLogo } from '../../components/shared/ProofDeskLogo'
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
    <div className="relative min-h-screen overflow-x-clip bg-pine-900 text-sage-50">
      <AnimatedBackdrop variant="auth" />

      <header className="relative z-20 border-b border-sage-200/12 bg-pine-900/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="transition-opacity hover:opacity-85">
            <ProofDeskLogo showBrandTag size="sm" />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              Sign in
            </Link>
            <Link to="/signup" className={buttonVariants({ size: 'sm' })}>
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <article className="pd-animate-enter rounded-3xl border border-sage-200/15 bg-pine-800/80 p-6 backdrop-blur-md sm:p-10">
          <p className="pd-mono text-[10px] uppercase tracking-[0.16em] text-mint-400">
            Legal Record · Last updated {updatedAt}
          </p>
          <h1 className="pd-display mt-2 text-3xl font-semibold tracking-tight text-sage-50">
            {title}
          </h1>
          <div className="mt-8 space-y-6 border-t border-sage-200/12 pt-8 text-sm leading-relaxed text-sage-100/90 [&_h2]:font-semibold [&_h2]:text-sage-50 [&_strong]:text-sage-200">
            {children}
          </div>
        </article>
      </main>

      <footer className="relative z-10 border-t border-sage-200/12 bg-pine-950">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-moss-400 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ProofDeskLogo showBrandTag={false} size="sm" />
            <span className="pd-mono text-[10px] uppercase tracking-[0.12em]">
              © {CURRENT_YEAR} Khronax
            </span>
          </div>
          <div className="pd-mono flex flex-wrap items-center gap-5 text-[11px] uppercase tracking-[0.08em]">
            <Link to="/terms" className="hover:text-sage-50">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-sage-50">
              Privacy
            </Link>
            <Link to="/refunds" className="hover:text-sage-50">
              Refunds
            </Link>
            <a
              href="mailto:billing@khronax.online"
              className="hover:text-sage-50"
            >
              billing@khronax.online
            </a>
            <Link to="/login" className="hover:text-sage-50">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
