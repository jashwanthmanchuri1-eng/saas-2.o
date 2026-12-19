import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  Menu,
  Minus,
  Sparkles,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatedBackdrop } from '../../components/shared/AnimatedBackdrop'
import { ProofDeskLogo } from '../../components/shared/ProofDeskLogo'
import { Badge } from '../../components/ui/Badge'
import { buttonVariants } from '../../components/ui/buttonVariants'
import { cn } from '../../lib/utils'

const CURRENT_YEAR = new Date().getFullYear()

const PREVIEW_STEPS = [
  {
    id: 'import',
    code: '01',
    label: 'Import',
    heading: 'Column-mapped spreadsheet intake',
    summary:
      'Sample preview: drop any .xlsx, .xls, or .csv questionnaire, map columns cleanly, and validate empty rows before saving.',
    rows: [
      { id: 'SEC-01', topic: 'Access Control', note: 'MFA enforced for production?', status: 'MAPPED', tone: 'success' as const },
      { id: 'SEC-02', topic: 'Cryptography', note: 'Encrypted at rest & transit?', status: 'MAPPED', tone: 'success' as const },
      { id: 'SEC-03', topic: 'Recovery', note: 'Documented RTO / RPO targets?', status: 'MAPPED', tone: 'success' as const },
    ],
  },
  {
    id: 'gaps',
    code: '02',
    label: 'Gap Audit',
    heading: 'ProofGap evidence-coverage audit',
    summary:
      'Sample preview: questions are grouped across 7 audit domains so you immediately see which policy to upload next.',
    rows: [
      { id: 'DOM-01', topic: 'Access & Identity', note: 'MFA / RBAC policy linked', status: 'VERIFIED', tone: 'success' as const },
      { id: 'DOM-02', topic: 'Encryption', note: 'TLS 1.2+ & AES-256 documented', status: 'VERIFIED', tone: 'success' as const },
      { id: 'DOM-03', topic: 'Backups & DR', note: 'Upload DR test report next', status: 'NEEDS_PROOF', tone: 'warning' as const },
    ],
  },
  {
    id: 'vault',
    code: '03',
    label: 'Vault',
    heading: 'Reusable Answer Vault matches',
    summary:
      'Sample preview: previously approved answers from your own workspace surface automatically for human review.',
    rows: [
      { id: 'VLT-14', topic: 'Prior Review', note: 'MFA enforced via SSO for admins', status: '78% MATCH', tone: 'info' as const },
      { id: 'VLT-21', topic: 'Prior Review', note: 'AES-256 at rest, TLS 1.3 transit', status: '84% MATCH', tone: 'info' as const },
    ],
  },
  {
    id: 'export',
    code: '04',
    label: 'Export',
    heading: 'Ordered Excel & Trust Snapshot delivery',
    summary:
      'Sample preview: export answers back to .xlsx in original row order, or copy a concise Markdown Trust Snapshot.',
    rows: [
      { id: 'OUT-01', topic: 'Enterprise.xlsx', note: 'Original row order preserved', status: 'READY', tone: 'success' as const },
      { id: 'OUT-02', topic: 'snapshot.md', note: 'Honest domain coverage ledger', status: 'READY', tone: 'success' as const },
    ],
  },
]

const FEATURES = [
  {
    icon: FileSpreadsheet,
    num: '01',
    title: 'Spreadsheet Import & Export',
    description:
      'Upload .xlsx, .xls, or .csv files, map question columns visually, validate empty rows, and export back to Excel in original order.',
  },
  {
    icon: Sparkles,
    num: '02',
    title: 'ProofGap Readiness Engine',
    description:
      'Computes live evidence coverage across 7 security audit domains and highlights the single document to upload next.',
  },
  {
    icon: BookOpenCheck,
    num: '03',
    title: 'Reusable Answer Vault',
    description:
      'Answer once, reuse forever. Approved responses index inside your organization vault to pre-fill repeat buyer spreadsheets.',
  },
  {
    icon: Lock,
    num: '04',
    title: 'Strict Tenant Isolation',
    description:
      'PostgreSQL Row Level Security isolates every table per organization. Policies stay in private storage with signed URLs.',
  },
]

const COMPARISON_ROWS = [
  { feature: 'Multi-tenant workspace & RLS isolation', starter: true, pro: true },
  { feature: 'Private encrypted evidence vault', starter: true, pro: true },
  { feature: 'Excel / CSV importer & ordered export', starter: true, pro: true },
  { feature: 'ProofGap Readiness Engine', starter: true, pro: true },
  { feature: 'Reusable Answer Vault matching', starter: true, pro: true },
  { feature: 'Sample questionnaire onboarding', starter: true, pro: true },
  { feature: 'Questionnaires allowance', starter: 'Up to 25', pro: 'Unlimited' },
  { feature: 'Workspace members allowance', starter: 'Up to 5', pro: 'Unlimited' },
  { feature: 'Markdown Trust Snapshot export', starter: true, pro: true },
  { feature: 'Priority email support', starter: false, pro: true },
]

const FAQS = [
  {
    q: 'Are Starter and Pro one-time payments?',
    a: 'Yes. Starter is ₹999 one-time and Pro is ₹2,999 one-time. Pick the workspace capacity you need cleanly.',
  },
  {
    q: 'Does ProofDesk invent answers or fake compliance certifications?',
    a: 'Never. Questions without linked evidence are explicitly flagged NEEDS_EVIDENCE and require human review before approval.',
  },
  {
    q: 'How is uploaded security documentation kept private?',
    a: 'Documents live inside private Supabase Storage buckets scoped strictly to your organization, protected by PostgreSQL Row Level Security and signed URLs.',
  },
  {
    q: 'Which spreadsheet formats are supported?',
    a: 'Import .xlsx, .xls, and .csv questionnaires with visual column mapping, validation preview, and ordered .xlsx export.',
  },
  {
    q: 'How do I contact support?',
    a: 'Email billing@khronax.online anytime or visit Help & Support inside your ProofDesk workspace.',
  },
]

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activePreviewId, setActivePreviewId] = useState<string>('import')
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  const activeStep =
    PREVIEW_STEPS.find((step) => step.id === activePreviewId) ?? PREVIEW_STEPS[0]

  return (
    <div className="relative min-h-screen overflow-x-clip bg-pine-900 text-sage-50">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-sage-200/12 bg-pine-900/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="transition-opacity hover:opacity-85">
            <ProofDeskLogo showBrandTag size="sm" />
          </Link>

          <nav className="pd-mono hidden items-center gap-7 text-[11px] uppercase tracking-[0.12em] text-moss-400 md:flex">
            <a href="#preview" className="transition-colors hover:text-sage-50">
              Preview
            </a>
            <a href="#features" className="transition-colors hover:text-sage-50">
              Features
            </a>
            <a href="#pricing" className="transition-colors hover:text-sage-50">
              Pricing
            </a>
            <a href="#faq" className="transition-colors hover:text-sage-50">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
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

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sage-200/20 bg-pine-800 text-sage-50 md:hidden"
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
          <div className="border-t border-sage-200/12 bg-pine-950 px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-sage-100">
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
              <div className="mt-2 flex flex-col gap-2 border-t border-sage-200/12 pt-3">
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
                  Get Started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-sage-200/12">
        <AnimatedBackdrop variant="landing" />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <div className="pd-animate-enter inline-flex items-center gap-2 rounded-full border border-sage-200/20 bg-pine-800/80 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
              <span className="pd-mono text-[10.5px] uppercase tracking-[0.14em] text-sage-200">
                Khronax · ProofDesk
              </span>
            </div>

            <h1 className="pd-display pd-animate-enter mt-6 text-4xl leading-[1.06] font-semibold tracking-[-0.03em] text-sage-50 sm:text-5xl lg:text-[3.75rem]">
              Security reviews,{' '}
              <span className="text-sage-200">calmly verified.</span>
            </h1>

            <p className="pd-animate-enter-delay-1 mt-5 max-w-xl text-base leading-relaxed text-moss-400">
              Import buyer spreadsheets, surface missing evidence with the{' '}
              <span className="font-medium text-sage-50">ProofGap Engine</span>,
              reuse approved answers, and deliver clean Excel exports without guesswork.
            </p>

            <div className="pd-animate-enter-delay-2 mt-8 flex flex-wrap items-center gap-3">
              <Link to="/signup" className={buttonVariants({ size: 'lg' })}>
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#preview"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                View Demo
              </a>
            </div>

            <div className="pd-animate-enter-delay-2 mt-9 flex flex-wrap items-center gap-6 border-t border-sage-200/12 pt-5">
              <div>
                <p className="pd-mono text-[10px] uppercase tracking-[0.12em] text-moss-500">
                  Starter
                </p>
                <p className="pd-mono mt-0.5 text-sm font-semibold text-sage-50">
                  ₹999 one-time
                </p>
              </div>
              <div className="hidden h-7 w-px bg-sage-200/12 sm:block" />
              <div>
                <p className="pd-mono text-[10px] uppercase tracking-[0.12em] text-moss-500">
                  Pro
                </p>
                <p className="pd-mono mt-0.5 text-sm font-semibold text-sage-50">
                  ₹2,999 one-time
                </p>
              </div>
              <div className="hidden h-7 w-px bg-sage-200/12 sm:block" />
              <div>
                <p className="pd-mono text-[10px] uppercase tracking-[0.12em] text-moss-500">
                  Isolation
                </p>
                <p className="pd-mono mt-0.5 text-sm font-semibold text-mint-400">
                  RLS Enforced
                </p>
              </div>
            </div>
          </div>

          {/* Right Botanical Bento Preview Card */}
          <div id="preview" className="lg:col-span-6 pd-animate-enter-delay-1">
            <div className="overflow-hidden rounded-3xl border border-sage-200/20 bg-pine-950/90 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-200/12 bg-pine-800/80 px-5 py-3.5">
                <span className="pd-mono text-[11px] uppercase tracking-[0.12em] text-sage-200">
                  Workspace Preview
                </span>
                <Badge tone="success">Sample Data</Badge>
              </div>

              <div className="grid grid-cols-2 border-b border-sage-200/12 bg-pine-900/60 p-2 sm:grid-cols-4">
                {PREVIEW_STEPS.map((step) => {
                  const active = activePreviewId === step.id
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActivePreviewId(step.id)}
                      className={cn(
                        'pd-mono cursor-pointer rounded-xl px-2.5 py-2 text-center text-[10.5px] font-medium uppercase tracking-[0.08em] transition-all',
                        active
                          ? 'bg-sage-200 text-pine-900 font-semibold'
                          : 'text-moss-400 hover:bg-pine-800 hover:text-sage-50',
                      )}
                    >
                      {step.code} {step.label}
                    </button>
                  )
                })}
              </div>

              <div className="p-5 sm:p-6">
                <h2 className="pd-display text-lg font-semibold text-sage-50">
                  {activeStep.heading}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-moss-400">
                  {activeStep.summary}
                </p>

                <div className="mt-5 space-y-2.5">
                  {activeStep.rows.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sage-200/12 bg-pine-900/90 px-4 py-3 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="pd-mono text-[10px] text-moss-500">
                          {row.id}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-sage-50">
                            {row.topic}
                          </p>
                          <p className="truncate text-[11px] text-moss-400">
                            {row.note}
                          </p>
                        </div>
                      </div>
                      <Badge tone={row.tone}>{row.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Bento Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="pd-mono text-[11px] uppercase tracking-[0.16em] text-mint-400">
            Capabilities
          </p>
          <h2 className="pd-display mt-2 text-3xl font-semibold tracking-tight text-sage-50 sm:text-4xl">
            Quietly engineered for high-trust security reviews.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, num, title, description }) => (
            <div
              key={num}
              className="group rounded-2xl border border-sage-200/15 bg-pine-800/65 p-6 transition-all duration-150 hover:border-sage-200/35 hover:bg-pine-800"
            >
              <div className="flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sage-200 text-pine-900">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="pd-mono text-xs text-moss-500">{num}</span>
              </div>
              <h3 className="pd-display mt-5 text-base font-semibold text-sage-50">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-moss-400">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section (High-contrast Pine + Sage pairing) */}
      <section
        id="pricing"
        className="border-t border-b border-sage-200/12 bg-pine-950/70 py-20"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <p className="pd-mono text-[11px] uppercase tracking-[0.16em] text-mint-400">
              Pricing
            </p>
            <h2 className="pd-display mt-2 text-3xl font-semibold tracking-tight text-sage-50 sm:text-4xl">
              Clear, one-time pricing.
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-moss-400">
              Choose the capacity your team needs and get started inside Settings.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {/* Starter (Deep Pine Card) */}
            <div className="flex flex-col justify-between rounded-3xl border border-sage-200/15 bg-pine-800/80 p-7 sm:p-8">
              <div>
                <p className="pd-mono text-[11px] uppercase tracking-[0.14em] text-moss-400">
                  Tier 01
                </p>
                <h3 className="pd-display mt-1 text-2xl font-semibold text-sage-50">
                  Starter
                </h3>
                <p className="mt-1 text-xs text-moss-400">
                  For small B2B teams responding to customer vendor reviews.
                </p>

                <div className="mt-6 flex items-baseline gap-2.5">
                  <span className="pd-mono text-4xl font-semibold tracking-tight text-sage-50">
                    ₹999
                  </span>
                  <span className="pd-mono text-[11px] uppercase tracking-[0.12em] text-moss-400">
                    one-time
                  </span>
                </div>

                <ul className="mt-7 space-y-3 border-t border-sage-200/12 pt-6 text-xs text-sage-100">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-400" />
                    <span>Up to 5 workspace members</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-400" />
                    <span>Up to 25 security questionnaires</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-400" />
                    <span>ProofGap Engine &amp; Trust Snapshot export</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-400" />
                    <span>Reusable Answer Vault &amp; Excel exports</span>
                  </li>
                </ul>
              </div>

              <Link
                to="/signup"
                className={buttonVariants({
                  variant: 'secondary',
                  size: 'lg',
                  className: 'mt-8 w-full justify-center',
                })}
              >
                Get Started with Starter
              </Link>
            </div>

            {/* Pro (Inverted Soft Sage Signature Card!) */}
            <div className="flex flex-col justify-between rounded-3xl border border-sage-200 bg-sage-200 p-7 text-pine-900 shadow-xl sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="pd-mono text-[11px] font-medium uppercase tracking-[0.14em] text-pine-700">
                    Tier 02
                  </p>
                  <span className="pd-mono rounded-full bg-pine-900 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-sage-200">
                    Recommended
                  </span>
                </div>
                <h3 className="pd-display mt-1 text-2xl font-semibold text-pine-950">
                  Pro
                </h3>
                <p className="mt-1 text-xs text-pine-700">
                  For growing SaaS teams running frequent enterprise diligence.
                </p>

                <div className="mt-6 flex items-baseline gap-2.5">
                  <span className="pd-mono text-4xl font-semibold tracking-tight text-pine-950">
                    ₹2,999
                  </span>
                  <span className="pd-mono text-[11px] font-medium uppercase tracking-[0.12em] text-pine-700">
                    one-time
                  </span>
                </div>

                <ul className="mt-7 space-y-3 border-t border-pine-900/15 pt-6 text-xs text-pine-900">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-900" />
                    <span>Unlimited workspace members</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-900" />
                    <span>Unlimited security questionnaires &amp; imports</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-900" />
                    <span>Full ProofGap &amp; Trust Snapshot Markdown exports</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-900" />
                    <span>Priority email support</span>
                  </li>
                </ul>
              </div>

              <Link
                to="/signup"
                className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-xl bg-pine-900 text-sm font-semibold text-sage-50 transition-colors hover:bg-pine-800"
              >
                Get Started with Pro
              </Link>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="mt-10 overflow-x-auto rounded-2xl border border-sage-200/15 bg-pine-900">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="pd-mono border-b border-sage-200/12 bg-pine-800/80 text-[10px] uppercase tracking-[0.1em] text-sage-200">
                  <th className="px-5 py-3.5 font-semibold">Capability</th>
                  <th className="px-5 py-3.5 text-center font-semibold">
                    Starter (₹999)
                  </th>
                  <th className="px-5 py-3.5 text-center font-semibold">
                    Pro (₹2,999)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-200/10">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-pine-800/40">
                    <td className="px-5 py-3 text-sage-100">{row.feature}</td>
                    <td className="px-5 py-3 text-center">
                      {typeof row.starter === 'boolean' ? (
                        row.starter ? (
                          <Check className="mx-auto h-4 w-4 text-mint-400" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-moss-500/50" />
                        )
                      ) : (
                        <span className="pd-mono font-medium text-sage-200">
                          {row.starter}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {typeof row.pro === 'boolean' ? (
                        row.pro ? (
                          <Check className="mx-auto h-4 w-4 text-mint-400" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-moss-500/50" />
                        )
                      ) : (
                        <span className="pd-mono font-semibold text-sage-50">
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
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <div className="mb-10 text-center">
          <p className="pd-mono text-[11px] uppercase tracking-[0.16em] text-mint-400">
            FAQ
          </p>
          <h2 className="pd-display mt-2 text-3xl font-semibold text-sage-50">
            Frequently asked questions
          </h2>
        </div>

        <div className="divide-y divide-sage-200/12 overflow-hidden rounded-2xl border border-sage-200/15 bg-pine-800/60">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-sage-50 hover:bg-pine-800"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-moss-400 transition-transform duration-150',
                      isOpen && 'rotate-180 text-mint-400',
                    )}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-xs leading-relaxed text-moss-400">
                    {item.a}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sage-200/12 bg-pine-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-moss-400 sm:px-6">
          <div className="flex items-center gap-3">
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
