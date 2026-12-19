import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  Menu,
  Minus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { buttonVariants } from '../../components/ui/buttonVariants'
import { cn } from '../../lib/utils'

const CURRENT_YEAR = new Date().getFullYear()

const PREVIEW_STEPS = [
  {
    id: 'import',
    label: '1. Import Sheet',
    heading: 'Drop any .xlsx, .xls, or .csv questionnaire',
    summary:
      'Sample preview: map buyer question and section columns in seconds, validate empty rows, and save cleanly to your isolated workspace.',
    rows: [
      { colA: 'Section', colB: 'Question (Sample)', status: 'Mapped' },
      { colA: 'Access Control', colB: 'Is MFA enforced for production access?', status: 'Valid' },
      { colA: 'Encryption', colB: 'Is data encrypted at rest and in transit?', status: 'Valid' },
      { colA: 'Backups & DR', colB: 'What are your documented RTO/RPO targets?', status: 'Valid' },
    ],
  },
  {
    id: 'gaps',
    label: '2. ProofGap Score',
    heading: 'See exactly which evidence document is missing',
    summary:
      'Sample preview: ProofGap classifies questions into 7 security domains and surfaces missing-proof blockers before you respond.',
    rows: [
      { colA: 'Access Control & Identity', colB: 'MFA / RBAC policy linked', status: 'Ready' },
      { colA: 'Encryption & Cryptography', colB: 'TLS 1.2+ & AES-256 documented', status: 'Ready' },
      { colA: 'Backups & Disaster Recovery', colB: 'Upload DR test report next', status: 'Gap' },
    ],
  },
  {
    id: 'vault',
    label: '3. Answer Vault',
    heading: 'Answer once, reuse approved responses forever',
    summary:
      'Sample preview: deterministic matching surfaces approved answers from prior buyer questionnaires with similarity scores.',
    rows: [
      { colA: 'Previous Review (Sample)', colB: 'MFA enforced via SSO for all admins', status: '78% match' },
      { colA: 'Previous Review (Sample)', colB: 'AES-256 at rest, TLS 1.3 in transit', status: '84% match' },
    ],
  },
  {
    id: 'export',
    label: '4. Export',
    heading: 'Deliver clean Excel & Trust Snapshot exports',
    summary:
      'Sample preview: download completed answers back to .xlsx preserving original row ordering, or copy a Markdown Trust Snapshot.',
    rows: [
      { colA: 'Enterprise_Review.xlsx', colB: 'Original row order preserved', status: 'Ready' },
      { colA: 'trust-snapshot.md', colB: 'Honest domain coverage summary', status: 'Ready' },
    ],
  },
] as const

const FEATURES = [
  {
    icon: FileSpreadsheet,
    title: 'Spreadsheet Import & Export',
    description:
      'Upload .xlsx, .xls, or .csv files, map columns visually, validate empty rows, and export back to Excel in original question order.',
  },
  {
    icon: Sparkles,
    title: 'ProofGap Readiness Engine',
    description:
      'Computes live evidence coverage across 7 security audit domains and recommends which document to upload next.',
  },
  {
    icon: BookOpenCheck,
    title: 'Reusable Answer Vault',
    description:
      'Automatically surfaces previously approved answers from your own organization to speed up repeat buyer reviews.',
  },
  {
    icon: Lock,
    title: 'Strict Tenant Isolation',
    description:
      'PostgreSQL Row Level Security and private storage buckets with short-lived signed URLs protect every uploaded policy.',
  },
]

const COMPARISON_ROWS = [
  { feature: 'Multi-tenant workspace & RLS isolation', starter: true, pro: true },
  { feature: 'Private encrypted evidence vault', starter: true, pro: true },
  { feature: 'Excel / CSV importer & ordered export', starter: true, pro: true },
  { feature: 'ProofGap Readiness Engine', starter: true, pro: true },
  { feature: 'Reusable Answer Vault matching', starter: true, pro: true },
  { feature: 'One-click sample questionnaire onboarding', starter: true, pro: true },
  { feature: 'Questionnaires allowance', starter: 'Up to 25', pro: 'Unlimited' },
  { feature: 'Workspace members allowance', starter: 'Up to 5', pro: 'Unlimited' },
  { feature: 'Markdown Trust Snapshot export', starter: true, pro: true },
  { feature: 'Priority support via email', starter: false, pro: true },
]

const FAQS = [
  {
    q: 'Are Starter and Pro really one-time payments?',
    a: 'Yes. Starter is ₹999 once and Pro is ₹2,999 once via Razorpay checkout. There are no recurring monthly or yearly charges on these plans.',
  },
  {
    q: 'Does ProofDesk invent answers or fake compliance certifications?',
    a: 'No. ProofDesk never fabricates compliance badges or unsupported answers. Questions without linked evidence are explicitly flagged as NEEDS_EVIDENCE and require human review before approval.',
  },
  {
    q: 'How is my uploaded security documentation kept private?',
    a: 'Every document is stored in a private Supabase Storage bucket scoped to your organization. Access uses PostgreSQL Row Level Security and short-lived signed URLs.',
  },
  {
    q: 'What spreadsheet formats can I import?',
    a: 'ProofDesk supports .xlsx, .xls, and .csv files with visual column mapping, row validation, and preview before saving.',
  },
  {
    q: 'How can I contact support?',
    a: 'Email billing@khronax.online anytime with your workspace email or visit Help & Support inside your ProofDesk dashboard.',
  },
]

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activePreviewId, setActivePreviewId] = useState<string>('import')
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  const activeStep =
    PREVIEW_STEPS.find((step) => step.id === activePreviewId) ?? PREVIEW_STEPS[0]

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-slate-900"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-sky-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span>ProofDesk</span>
            <span className="hidden text-[11px] font-normal text-slate-400 sm:inline">
              by Khronax
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-600 md:flex">
            <a href="#preview" className="hover:text-slate-900">
              Preview
            </a>
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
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

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              <a href="#preview" onClick={() => setMobileMenuOpen(false)}>
                Preview
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                Features
              </a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>
                Pricing
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
                FAQ
              </a>
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
                <Link
                  to="/login"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'sm',
                    className: 'justify-center',
                  })}
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className={buttonVariants({
                    size: 'sm',
                    className: 'justify-center',
                  })}
                >
                  Get started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="border-b border-slate-100 bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Evidence-backed security reviews for B2B software teams</span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Answer enterprise security questionnaires with real evidence — not guesswork.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600">
              ProofDesk helps small B2B software companies import customer security spreadsheets, flag missing proof with the <strong>ProofGap Engine</strong>, reuse approved answers, and export clean Excel responses.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/signup" className={buttonVariants({ size: 'lg' })}>
                <span>Create workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#pricing"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                View one-time pricing
              </a>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              One-time payment plans · Starter ₹999 · Pro ₹2,999 · No recurring fees
            </p>
          </div>

          {/* Interactive Product Preview */}
          <div
            id="preview"
            className="mx-auto mt-14 max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Interactive Product Walkthrough
                </p>
                <p className="text-[11px] text-slate-500">
                  Illustrative sample data showing the real ProofDesk workflow.
                </p>
              </div>
              <Badge tone="neutral">Sample preview</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {PREVIEW_STEPS.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActivePreviewId(step.id)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    activePreviewId === step.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
                  )}
                >
                  {step.label}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h3 className="text-sm font-semibold text-slate-900">
                {activeStep.heading}
              </h3>
              <p className="mt-1 text-xs text-slate-600">{activeStep.summary}</p>

              <div className="mt-4 divide-y divide-slate-200/80 overflow-hidden rounded-lg border border-slate-200 bg-white">
                {activeStep.rows.map((row, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-slate-800">{row.colA}</span>
                    <span className="flex-1 text-slate-500 sm:text-center">
                      {row.colB}
                    </span>
                    <Badge
                      tone={
                        row.status === 'Gap'
                          ? 'warning'
                          : row.status.includes('match')
                            ? 'info'
                            : 'success'
                      }
                    >
                      {row.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            Platform capabilities
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Built for accurate, defensible security responses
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

      {/* Pricing (ONE-TIME PAYMENTS ONLY) */}
      <section
        id="pricing"
        className="border-t border-slate-100 bg-slate-50 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              One-time pricing
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Pay once. No subscriptions or hidden renewals.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              Choose the plan that fits your team and complete checkout securely via Razorpay inside Settings.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Starter */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Starter
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  For small B2B software teams handling customer vendor reviews.
                </p>

                <div className="mt-5 flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tracking-tight text-slate-950">
                    ₹999
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    One-time payment
                  </span>
                </div>

                <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 text-xs text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Up to 5 workspace members</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Up to 25 security questionnaires</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>ProofGap Engine &amp; Trust Snapshot export</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Reusable Answer Vault & Excel exports</span>
                  </li>
                </ul>
              </div>

              <Link
                to="/signup"
                className={buttonVariants({
                  variant: 'secondary',
                  size: 'md',
                  className: 'mt-8 w-full justify-center',
                })}
              >
                Get Starter · ₹999
              </Link>
            </div>

            {/* Pro */}
            <div className="flex flex-col justify-between rounded-2xl border-2 border-slate-900 bg-white p-6 shadow-sm sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">Pro</h3>
                  <Badge tone="neutral">Recommended</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  For growing SaaS teams running frequent enterprise diligence.
                </p>

                <div className="mt-5 flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tracking-tight text-slate-950">
                    ₹2,999
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    One-time payment
                  </span>
                </div>

                <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 text-xs text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Unlimited workspace members</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Unlimited security questionnaires & imports</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Full ProofGap & Trust Snapshot Markdown exports</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Priority email support</span>
                  </li>
                </ul>
              </div>

              <Link
                to="/signup"
                className={buttonVariants({
                  variant: 'primary',
                  size: 'md',
                  className: 'mt-8 w-full justify-center',
                })}
              >
                Get Pro · ₹2,999
              </Link>
            </div>
          </div>

          {/* Honest comparison table */}
          <div className="mt-10 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-semibold">Included capability</th>
                  <th className="px-4 py-3 text-center font-semibold">
                    Starter (₹999)
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    Pro (₹2,999)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-4 py-2.5 text-slate-700">{row.feature}</td>
                    <td className="px-4 py-2.5 text-center">
                      {typeof row.starter === 'boolean' ? (
                        row.starter ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-600" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-slate-300" />
                        )
                      ) : (
                        <span className="font-medium text-slate-800">
                          {row.starter}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {typeof row.pro === 'boolean' ? (
                        row.pro ? (
                          <Check className="mx-auto h-4 w-4 text-emerald-600" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-slate-300" />
                        )
                      ) : (
                        <span className="font-medium text-slate-900">
                          {row.pro}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            FAQ
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-slate-900 hover:bg-slate-50"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-slate-400 transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-xs leading-relaxed text-slate-600">
                    {item.a}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:px-6">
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
