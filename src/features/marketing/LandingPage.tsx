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
import { BrandLogo } from '../../components/shared/BrandLogo'
import { BrandWatermark } from '../../components/shared/BrandWatermark'
import { ThemeToggle } from '../../components/shared/ThemeToggle'
import { Badge } from '../../components/ui/Badge'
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
    tint: 'blue' as const,
    title: 'Spreadsheet Import & Export',
    description:
      'Upload .xlsx, .xls, or .csv files, map question columns visually, validate empty rows, and export back to Excel in original order.',
  },
  {
    icon: Sparkles,
    tint: 'pink' as const,
    title: 'ProofGap Readiness Engine',
    description:
      'Computes live evidence coverage across 7 security audit domains and highlights the single document to upload next.',
  },
  {
    icon: BookOpenCheck,
    tint: 'blue' as const,
    title: 'Reusable Answer Vault',
    description:
      'Answer once, reuse forever. Approved responses index inside your organization vault to pre-fill repeat buyer spreadsheets.',
  },
  {
    icon: Lock,
    tint: 'pink' as const,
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
    q: 'How does the ₹99 starter subscription and autopay work?',
    a: 'You pay ₹99 today for your first 30 days of access. After one month, Razorpay autopay renews at ₹999/month for Starter or ₹2,999/month for Pro. You can cancel anytime before your renewal date.',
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
    a: 'Email contactkhronax@khronax.online anytime or visit Help & Support inside your ProofDesk workspace.',
  },
]

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activePreviewId, setActivePreviewId] = useState<string>('import')
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  const activeStep =
    PREVIEW_STEPS.find((step) => step.id === activePreviewId) ?? PREVIEW_STEPS[0]

  return (
    <div className="theme-landing relative min-h-screen overflow-x-clip bg-transparent text-neu-text">
      <AnimatedBackdrop variant="landing" />

      {/* Soft Neumorphic Header */}
      <header className="sticky top-0 z-30 bg-neu-base/80 px-4 py-3.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link to="/" className="transition-opacity hover:opacity-90">
            <BrandLogo size="sm" surface="dark" animate="nav" />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-neu-text md:flex">
            <a href="#preview" className="hover:text-neu-heading">
              Preview
            </a>
            <a href="#features" className="hover:text-neu-heading">
              Features
            </a>
            <a href="#pricing" className="hover:text-neu-heading">
              Pricing
            </a>
            <a href="#faq" className="hover:text-neu-heading">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <Link
              to="/login"
              className="button !min-h-10 !px-4 !text-xs inline-flex items-center justify-center"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="button !min-h-10 !px-5 !text-xs inline-flex items-center justify-center text-neu-accent"
            >
              Get Started
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="button !min-h-10 !min-w-10 !p-0 inline-flex items-center justify-center"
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
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="card mx-auto mt-3 max-w-6xl !p-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-semibold text-neu-heading">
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
              <div className="mt-2 flex flex-col gap-2.5 pt-2">
                <Link
                  to="/login"
                  className="button !min-h-11 inline-flex items-center justify-center text-xs"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="button !min-h-11 inline-flex items-center justify-center text-xs text-neu-accent"
                >
                  Get Started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Responsive Hero: 1 col mobile -> 12-col laptop/PC */}
      <section className="relative mx-auto max-w-6xl overflow-hidden px-4 py-10 sm:px-6 lg:py-16">
        <BrandWatermark variant="hero" />
        <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <Badge tone="info">Khronax · ProofDesk</Badge>

            <h1 className="mt-5 !text-[2.25rem] leading-[1.08] font-semibold tracking-tight text-neu-heading sm:!text-[3rem] lg:!text-[3.5rem]">
              Security reviews, calmly verified.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-neu-text sm:text-base">
              Import buyer spreadsheets, surface missing evidence with the{' '}
              <span className="font-semibold text-neu-heading">
                ProofGap Engine
              </span>
              , reuse approved answers, and deliver clean Excel exports.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/signup"
                className="button button--primary inline-flex items-center gap-2 text-neu-accent"
              >
                <span>Start for ₹99</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#preview"
                className="button inline-flex items-center justify-center text-sm"
              >
                View Demo
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="inset !p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neu-text">
                  Month 1
                </p>
                <p className="mt-0.5 text-sm font-semibold text-neu-heading">
                  ₹99 intro
                </p>
              </div>
              <div className="inset !p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neu-text">
                  Autopay
                </p>
                <p className="mt-0.5 text-sm font-semibold text-neu-heading">
                  ₹999 / ₹2,999 mo
                </p>
              </div>
              <div className="inset !p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neu-text">
                  Isolation
                </p>
                <p className="mt-0.5 text-sm font-semibold text-neu-heading">
                  RLS Enforced
                </p>
              </div>
            </div>
          </div>

          {/* 16:9 Macro Desk Animated Visual + Interactive Dossier */}
          <div id="preview" className="min-w-0 space-y-5 lg:col-span-6">
            {/* 16:9 Macro Desk Illustrated Scene */}
            <div className="card !p-3 sm:!p-4">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0e2b1e] shadow-inner">
                <svg
                  viewBox="0 0 640 360"
                  className="h-full w-full"
                  role="img"
                  aria-label="Illustrated dark green desk with cream security questionnaire, orange ink connectors, and approval stamp"
                >
                  {/* Dark green desk matte surface */}
                  <rect width="640" height="360" fill="#0e2b1e" />
                  <circle cx="520" cy="60" r="180" fill="#174430" opacity="0.45" />

                  {/* Evidence document cards on right */}
                  <rect x="440" y="65" width="145" height="92" rx="10" fill="#f3ede0" />
                  <rect x="456" y="84" width="84" height="7" rx="3" fill="#3f3f46" opacity="0.7" />
                  <rect x="456" y="100" width="108" height="5" rx="2.5" fill="#52525b" opacity="0.45" />
                  <rect x="456" y="114" width="96" height="5" rx="2.5" fill="#52525b" opacity="0.45" />

                  <rect x="440" y="185" width="145" height="92" rx="10" fill="#f3ede0" />
                  <rect x="456" y="204" width="92" height="7" rx="3" fill="#3f3f46" opacity="0.7" />
                  <rect x="456" y="220" width="102" height="5" rx="2.5" fill="#52525b" opacity="0.45" />

                  {/* Cream security questionnaire sheet on left */}
                  <rect x="52" y="42" width="286" height="276" rx="12" fill="#f8f3e8" />
                  <rect x="74" y="72" width="140" height="9" rx="4" fill="#3f3f46" opacity="0.8" />
                  <rect x="74" y="106" width="225" height="6" rx="3" fill="#52525b" opacity="0.35" />
                  <rect x="74" y="128" width="190" height="6" rx="3" fill="#52525b" opacity="0.55" />
                  <rect x="74" y="162" width="225" height="6" rx="3" fill="#52525b" opacity="0.35" />
                  <rect x="74" y="184" width="205" height="6" rx="3" fill="#52525b" opacity="0.55" />
                  <rect x="74" y="218" width="225" height="6" rx="3" fill="#52525b" opacity="0.35" />
                  <rect x="74" y="240" width="175" height="6" rx="3" fill="#52525b" opacity="0.55" />

                  {/* Thin orange ink lines connecting answers to evidence */}
                  <path
                    d="M270 131 C355 131, 365 110, 440 110"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="neu-ink-line"
                  />
                  <path
                    d="M282 187 C360 187, 370 230, 440 230"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="neu-ink-line"
                  />

                  {/* Orange approval stamp pressing down */}
                  <g className="neu-stamp-anim" style={{ transformOrigin: '266px 266px' }}>
                    <circle cx="266" cy="266" r="28" fill="none" stroke="#ea580c" strokeWidth="3" />
                    <circle cx="266" cy="266" r="21" fill="none" stroke="#ea580c" strokeWidth="1.5" strokeDasharray="4 3" />
                    <path
                      d="M256 266L263 273L277 258"
                      fill="none"
                      stroke="#ea580c"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                </svg>
              </div>
            </div>

            {/* Interactive Sample Preview */}
            <div className="card !p-4 sm:!p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-neu-heading">
                  Workspace Preview
                </span>
                <Badge tone="info">Sample Data</Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PREVIEW_STEPS.map((step) => {
                  const active = activePreviewId === step.id
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActivePreviewId(step.id)}
                      className={cn(
                        'button !min-h-10 !min-w-0 !px-2 !text-[11px]',
                        active &&
                          '!shadow-[inset_-4px_-4px_10px_#ffffff,inset_4px_4px_10px_#d0d0d0] text-neu-accent',
                      )}
                    >
                      {step.code} {step.label}
                    </button>
                  )
                })}
              </div>

              <div className="inset mt-4 !p-4">
                <h2 className="text-sm font-semibold text-neu-heading">
                  {activeStep.heading}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neu-text">
                  {activeStep.summary}
                </p>

                <div className="mt-4 space-y-2.5">
                  {activeStep.rows.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-col gap-2 rounded-xl bg-neu-base p-3 text-xs shadow-[-3px_-3px_8px_#ffffff,3px_3px_8px_#d0d0d0] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-neu-heading">
                          {row.topic}
                        </p>
                        <p className="truncate text-[11px] text-neu-text">
                          {row.note}
                        </p>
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

      {/* Capabilities Grid: 1 col mobile -> 2 cols laptop/PC */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-neu-accent">
            Capabilities
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-neu-heading sm:text-3xl">
            Quietly engineered for high-trust security reviews.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {FEATURES.map(({ icon: Icon, tint, title, description }) => (
            <div key={title} className="card">
              <div className={cn('chip', tint === 'pink' && 'chip--pink')}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-semibold text-neu-heading">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neu-text">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-neu-accent">
            Subscription Pricing
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-neu-heading sm:text-3xl">
            Start for ₹99. Autopay after 30 days.
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-neu-text">
            Try ProofDesk for ₹99 during month 1 via Razorpay Autopay. Cancel anytime before renewal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Starter */}
          <div className="card flex flex-col justify-between">
            <div>
              <Badge tone="neutral">Starter</Badge>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-semibold text-neu-heading">
                  ₹99
                </span>
                <span className="text-xs font-semibold text-neu-text">
                  first month
                </span>
              </div>
              <p className="mt-1 text-xs text-neu-text">
                Then <strong className="text-neu-heading">₹999/month</strong> autopay after 30 days
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-neu-text">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Up to 5 workspace members</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Up to 25 security questionnaires</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>ProofGap Engine &amp; Trust Snapshot export</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Reusable Answer Vault &amp; Excel exports</span>
                </li>
              </ul>
            </div>

            <Link
              to="/signup"
              className="button mt-8 inline-flex w-full items-center justify-center text-sm"
            >
              Start Starter · ₹99
            </Link>
          </div>

          {/* Pro */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge tone="info">Pro</Badge>
                <Badge tone="neutral">Recommended</Badge>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-semibold text-neu-heading">
                  ₹99
                </span>
                <span className="text-xs font-semibold text-neu-text">
                  first month
                </span>
              </div>
              <p className="mt-1 text-xs text-neu-text">
                Then <strong className="text-neu-heading">₹2,999/month</strong> autopay after 30 days
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-neu-text">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Unlimited workspace members</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Unlimited security questionnaires &amp; imports</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Full ProofGap &amp; Trust Snapshot Markdown exports</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neu-accent" />
                  <span>Priority email support</span>
                </li>
              </ul>
            </div>

            <Link
              to="/signup"
              className="button button--primary mt-8 inline-flex w-full items-center justify-center text-neu-heading"
            >
              Start Pro · ₹99
            </Link>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="card mt-8 overflow-x-auto !p-4 sm:!p-6">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead>
              <tr className="border-b border-neu-dark/40 text-neu-heading">
                <th className="py-3 pr-4 font-semibold">Capability</th>
                <th className="px-3 py-3 text-center font-semibold">
                  Starter (₹99 → ₹999/mo)
                </th>
                <th className="px-3 py-3 text-center font-semibold">
                  Pro (₹99 → ₹2,999/mo)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neu-dark/25">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="py-3 pr-4 text-neu-text">{row.feature}</td>
                  <td className="px-3 py-3 text-center">
                    {typeof row.starter === 'boolean' ? (
                      row.starter ? (
                        <Check className="mx-auto h-4 w-4 text-neu-accent" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-neu-text/40" />
                      )
                    ) : (
                      <span className="font-semibold text-neu-heading">
                        {row.starter}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {typeof row.pro === 'boolean' ? (
                      row.pro ? (
                        <Check className="mx-auto h-4 w-4 text-neu-accent" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-neu-text/40" />
                      )
                    ) : (
                      <span className="font-semibold text-neu-heading">
                        {row.pro}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-neu-accent">
            FAQ
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-neu-heading sm:text-3xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-4">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <div key={item.q} className="card !p-4 sm:!p-5">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-sm font-semibold text-neu-heading"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-neu-text transition-transform duration-150',
                      isOpen && 'rotate-180 text-neu-accent',
                    )}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-xs leading-relaxed text-neu-text">
                    {item.a}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="card relative overflow-hidden flex flex-wrap items-center justify-between gap-4 !p-5 text-xs text-neu-text">
          <BrandWatermark variant="footer" />
          <div className="relative z-10 flex items-center gap-3">
            <BrandLogo size="sm" surface="dark" animate="nav" />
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
