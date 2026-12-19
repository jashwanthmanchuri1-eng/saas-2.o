import {
  ArrowRight,
  BookOpenCheck,
  Check,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { buttonVariants } from '../../components/ui/buttonVariants'

const FEATURES = [
  {
    icon: FileSpreadsheet,
    title: 'Import Any Buyer Spreadsheet',
    description:
      'Upload .xlsx, .xls, or .csv questionnaires, map columns cleanly, validate empty rows, and export back to Excel in original order.',
  },
  {
    icon: Sparkles,
    title: 'ProofGap Readiness Engine',
    description:
      'Automatically scores your evidence coverage across 7 security audit domains and highlights the exact policy to upload next.',
  },
  {
    icon: BookOpenCheck,
    title: 'Reusable Answer Vault',
    description:
      'Answer once, reuse forever. Every human-approved answer is stored in your organization library to auto-fill future questionnaires.',
  },
  {
    icon: Lock,
    title: 'Strict Tenant Isolation',
    description:
      'PostgreSQL Row Level Security and private storage buckets with signed URLs ensure customer evidence never crosses organizations.',
  },
]

const PLANS = [
  {
    name: 'ProofDesk Starter',
    intro: '₹19',
    recurring: '₹999',
    subtitle: 'For Seed & growing B2B SaaS teams closing enterprise deals.',
    features: [
      'Up to 5 workspace members',
      '25 security questionnaires / month',
      'Private encrypted evidence vault',
      'ProofGap Readiness Engine & Markdown exports',
      'Reusable Answer Vault auto-matching',
    ],
  },
  {
    name: 'ProofDesk Pro',
    intro: '₹19',
    recurring: '₹2,999',
    subtitle: 'For fast-scaling software teams running high-volume security reviews.',
    popular: true,
    features: [
      'Unlimited workspace members',
      'Unlimited questionnaires & spreadsheet imports',
      'Priority evidence indexing & full audit trail',
      'Executive Trust Snapshot reports',
      'Reusable Answer Vault across all teams',
    ],
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight text-slate-900">
            <img src="/logo.svg" alt="ProofDesk" className="h-6 w-6" />
            <span>ProofDesk</span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-600 sm:flex">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Pricing
            </a>
            <Link to="/privacy" className="hover:text-slate-900">
              Security
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/login" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              Sign in
            </Link>
            <Link to="/signup" className={buttonVariants({ size: 'sm' })}>
              Start for ₹19
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Evidence-backed security reviews for modern B2B SaaS</span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Answer enterprise security questionnaires in minutes, not weeks.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600">
              Stop digging through old spreadsheets and Slack threads. ProofDesk centralizes your security evidence, pinpoints missing-proof gaps with the <strong>ProofGap Engine</strong>, and reuses approved answers with strict human review.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/signup" className={buttonVariants({ size: 'lg' })}>
                <span>Start first month for ₹19</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#pricing"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                View pricing
              </a>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              ₹19 intro month · Auto-renews at ₹999/mo (Starter) or ₹2,999/mo (Pro) · Cancel anytime
            </p>
          </div>

          {/* Product Preview Card */}
          <div className="mx-auto mt-12 max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  ProofGap Readiness Engine · Sample Enterprise Review
                </p>
                <p className="text-[11px] text-slate-500">
                  100% grounded in verified organization evidence — zero hallucinated answers.
                </p>
              </div>
              <Badge tone="success">Zero fake certifications</Badge>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Access Control & Identity
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200">
                  <div className="h-full w-4/5 rounded-full bg-emerald-600" />
                </div>
                <p className="mt-2 text-[11px] font-medium text-emerald-700">
                  Evidence verified
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Encryption & Cryptography
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200">
                  <div className="h-full w-full rounded-full bg-emerald-600" />
                </div>
                <p className="mt-2 text-[11px] font-medium text-emerald-700">
                  Approved & reusable
                </p>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5">
                <p className="text-[11px] font-medium text-slate-700">
                  Backups & Disaster Recovery
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-amber-200/70">
                  <div className="h-full w-1/3 rounded-full bg-amber-500" />
                </div>
                <p className="mt-2 text-[11px] font-medium text-amber-800">
                  NEEDS_EVIDENCE flagged
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            Built for real security reviews
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Everything small B2B teams need to pass vendor diligence faster
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section
        id="pricing"
        className="border-t border-slate-100 bg-slate-50 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              Simple, transparent pricing
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Try ProofDesk for ₹19. Pay enterprise-grade pricing never.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              Start with 30 days for ₹19 via Razorpay Autopay. Cancel anytime before renewal.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={
                  plan.popular
                    ? 'flex flex-col justify-between rounded-2xl border-2 border-slate-900 bg-white p-6 shadow-sm sm:p-8'
                    : 'flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8'
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {plan.name}
                    </h3>
                    {plan.popular && <Badge tone="neutral">Most popular</Badge>}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {plan.subtitle}
                  </p>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-4xl font-semibold tracking-tight text-slate-950">
                      {plan.intro}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      first month
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Then <strong className="text-slate-900">{plan.recurring}/month</strong> autopay after 30 days
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-xs text-slate-700"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/signup"
                  className={buttonVariants({
                    variant: plan.popular ? 'primary' : 'secondary',
                    size: 'md',
                    className: 'mt-8 w-full justify-center',
                  })}
                >
                  Start for ₹19
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2 font-medium text-slate-800">
            <img src="/logo.svg" alt="ProofDesk" className="h-5 w-5" />
            <span>ProofDesk · khronax.online</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/terms" className="hover:text-slate-900">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-slate-900">
              Privacy Policy
            </Link>
            <Link to="/refunds" className="hover:text-slate-900">
              Refund & Cancellation
            </Link>
            <Link to="/login" className="hover:text-slate-900">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
