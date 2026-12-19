import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatedBackdrop } from '../../components/shared/AnimatedBackdrop'
import { BrandLogo } from '../../components/shared/BrandLogo'
import { BrandWatermark } from '../../components/shared/BrandWatermark'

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
    <div className="relative min-h-screen overflow-x-clip bg-neu-base text-neu-text">
      <AnimatedBackdrop variant="auth" />

      <header className="relative z-20 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <Link to="/" className="transition-opacity hover:opacity-90">
            <BrandLogo size="sm" animate="nav" />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="button !min-h-10 !px-4 !text-xs inline-flex items-center justify-center"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="button !min-h-10 !px-4 !text-xs inline-flex items-center justify-center text-neu-accent"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <article className="card">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-neu-accent">
            Legal Record · Last updated {updatedAt}
          </p>
          <h1 className="mt-2 !text-3xl font-semibold tracking-tight text-neu-heading">
            {title}
          </h1>
          <div className="mt-6 space-y-6 border-t border-neu-dark/30 pt-6 text-sm leading-relaxed text-neu-text [&_h2]:font-semibold [&_h2]:text-neu-heading [&_strong]:text-neu-heading">
            {children}
          </div>
        </article>
      </main>

      <footer className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="card relative overflow-hidden flex flex-wrap items-center justify-between gap-4 !p-5 text-xs text-neu-text">
          <BrandWatermark variant="footer" />
          <div className="relative z-10 flex items-center gap-2.5">
            <BrandLogo size="sm" animate="nav" />
            <span>© {CURRENT_YEAR} Khronax</span>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-4 font-semibold">
            <Link to="/terms" className="hover:text-neu-heading">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-neu-heading">
              Privacy
            </Link>
            <Link to="/refunds" className="hover:text-neu-heading">
              Refunds
            </Link>
            <a
              href="mailto:contactkhronax@khronax.online"
              className="hover:text-neu-heading"
            >
              contactkhronax@khronax.online
            </a>
            <a
              href="https://www.instagram.com/mr_trying_to_be_extrovert_?lqvp=MWY4Y2dxbGF5NTExZg=="
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-neu-heading"
            >
              Instagram
            </a>
            <Link to="/login" className="hover:text-neu-heading">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
