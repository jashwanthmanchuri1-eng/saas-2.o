import {
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  RefreshCw,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { useToast } from '../../hooks/useToast'
import { cn } from '../../lib/utils'
import {
  createRazorpaySubscription,
  ensureRazorpayScriptLoaded,
  getRazorpayKeyId,
  verifyRazorpaySubscription,
  type BillingPlanId,
  type VerifySubscriptionResponse,
} from '../../services/billingService'
import type { Organization } from '../../types/domain'

interface SubscriptionPlanOption {
  id: BillingPlanId
  name: string
  introLabel: string
  recurringLabel: string
  description: string
  features: string[]
  recommended?: boolean
}

const PLAN_OPTIONS: SubscriptionPlanOption[] = [
  {
    id: 'starter',
    name: 'Starter',
    introLabel: '₹99',
    recurringLabel: '₹999',
    description: 'For small B2B teams responding to customer security reviews.',
    features: [
      'Up to 5 workspace members',
      'Up to 25 security questionnaires',
      'ProofGap Engine & Trust Snapshot export',
      'Reusable Answer Vault & Excel exports',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    introLabel: '₹99',
    recurringLabel: '₹2,999',
    description: 'For growing SaaS teams handling frequent enterprise diligence.',
    recommended: true,
    features: [
      'Unlimited workspace members',
      'Unlimited security questionnaires & imports',
      'Full ProofGap & Trust Snapshot Markdown exports',
      'Priority email support',
    ],
  },
]

const COMPARISON_ROWS = [
  { label: 'Workspace members', starter: 'Up to 5', pro: 'Unlimited' },
  { label: 'Questionnaires', starter: 'Up to 25', pro: 'Unlimited' },
  { label: 'Private evidence vault (RLS)', starter: true, pro: true },
  { label: 'Excel / CSV import & export', starter: true, pro: true },
  { label: 'ProofGap Readiness Engine', starter: true, pro: true },
  { label: 'Reusable Answer Vault', starter: true, pro: true },
  { label: 'Priority email support', starter: false, pro: true },
]

interface VerifiedSubscriptionState extends VerifySubscriptionResponse {
  planName: string
  recurringLabel: string
  nextChargeDate: string
}

function formatRenewalDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function BillingCard({
  organization,
  userEmail,
}: {
  organization: Organization | null
  userEmail?: string
}) {
  const { pushToast } = useToast()
  const [selectedPlanId, setSelectedPlanId] = useState<BillingPlanId>('starter')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [verifiedSub, setVerifiedSub] =
    useState<VerifiedSubscriptionState | null>(null)

  const outcomeHandledRef = useRef(false)

  const selectedPlan =
    PLAN_OPTIONS.find((plan) => plan.id === selectedPlanId) ?? PLAN_OPTIONS[0]

  const keyId = getRazorpayKeyId()

  const handleStartSubscription = async () => {
    setError(null)
    setNotice(null)
    setVerifiedSub(null)

    if (!keyId) {
      setError('Billing public key is not configured for this environment.')
      return
    }

    setLoading(true)
    outcomeHandledRef.current = false

    try {
      await ensureRazorpayScriptLoaded()

      if (typeof window.Razorpay !== 'function') {
        throw new Error('Payment checkout is unavailable in this browser.')
      }

      const subscription = await createRazorpaySubscription({
        plan_id: selectedPlan.id,
        organization_id: organization?.id,
        organization_name: organization?.name,
        customer_email: userEmail,
      })

      const checkout = new window.Razorpay({
        key: keyId,
        subscription_id: subscription.subscription_id,
        name: 'ProofDesk',
        description: `${selectedPlan.name} — ₹99 today, then ${selectedPlan.recurringLabel}/month autopay`,
        prefill: {
          name: organization?.name,
          email: userEmail,
        },
        notes: {
          plan: selectedPlan.id,
          ...(organization ? { organization_id: organization.id } : {}),
        },
        theme: {
          color: '#0b1220',
        },
        modal: {
          ondismiss: () => {
            if (!outcomeHandledRef.current) {
              setNotice('Subscription authorization was closed before completion.')
              pushToast({
                tone: 'info',
                title: 'Checkout cancelled',
                description: 'No payment was charged.',
              })
              setLoading(false)
            }
          },
        },
        handler: async (result) => {
          outcomeHandledRef.current = true
          try {
            if (!result.razorpay_subscription_id) {
              throw new Error('Subscription reference was missing from callback.')
            }

            const verification = await verifyRazorpaySubscription({
              razorpay_payment_id: result.razorpay_payment_id,
              razorpay_subscription_id: result.razorpay_subscription_id,
              razorpay_signature: result.razorpay_signature,
            })

            const nextChargeDate = formatRenewalDate(subscription.next_charge_at)
            setVerifiedSub({
              ...verification,
              planName: selectedPlan.name,
              recurringLabel: selectedPlan.recurringLabel,
              nextChargeDate,
            })

            pushToast({
              tone: 'success',
              title: `${selectedPlan.name} autopay active`,
              description: `₹99 intro verified. Next charge ${selectedPlan.recurringLabel} on ${nextChargeDate}.`,
            })
          } catch (verifyErr) {
            const msg =
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Subscription verification failed.'
            setError(msg)
            pushToast({
              tone: 'error',
              title: 'Verification failed',
              description: msg,
            })
          } finally {
            setLoading(false)
          }
        },
      })

      checkout.on('payment.failed', (failure) => {
        outcomeHandledRef.current = true
        const description =
          failure?.error?.description ??
          'Autopay authorization could not be completed.'
        setError(description)
        pushToast({
          tone: 'error',
          title: 'Authorization failed',
          description,
        })
        setLoading(false)
      })

      checkout.open()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to start subscription checkout.',
      )
      setLoading(false)
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-slate-500" />
            <CardTitle>Subscription &amp; autopay billing</CardTitle>
          </div>
          <Badge tone={verifiedSub ? 'success' : 'info'}>
            {verifiedSub ? (
              'Autopay active'
            ) : (
              <span className="flex items-center gap-1">
                <RefreshCw className="h-3 w-3" />
                <span>₹99 intro month · Cancel anytime</span>
              </span>
            )}
          </Badge>
        </div>
        <CardDescription>
          Start today for <strong>₹99</strong> for your first 30 days. After one month, Razorpay autopay renews your selected plan automatically (<strong>₹999/mo</strong> Starter or <strong>₹2,999/mo</strong> Pro).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="info">{notice}</Alert>}
        {verifiedSub && (
          <Alert tone="success">
            <div className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4" />
                {verifiedSub.planName} autopay mandate verified
              </span>
              <span className="text-xs">
                Today&apos;s intro charge: <strong>₹99</strong> · Next recurring charge:{' '}
                <strong>{verifiedSub.recurringLabel}</strong> on{' '}
                <strong>{verifiedSub.nextChargeDate}</strong>
              </span>
              <span className="font-mono text-[11px]">
                Subscription: {verifiedSub.subscription_id} · Payment:{' '}
                {verifiedSub.payment_id}
              </span>
            </div>
          </Alert>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {PLAN_OPTIONS.map((plan) => {
            const isSelected = plan.id === selectedPlanId
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                disabled={loading}
                aria-pressed={isSelected}
                className={cn(
                  'flex flex-col justify-between rounded-xl border p-5 text-left transition-all',
                  isSelected
                    ? 'border-slate-900 bg-slate-50/80 ring-1 ring-slate-900 dark:border-sky-500 dark:bg-navy-800 dark:ring-sky-500'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-navy-900',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {plan.name}
                    </span>
                    {plan.recommended && (
                      <Badge tone="neutral">Recommended</Badge>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                      {plan.introLabel}
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      first month
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Then{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {plan.recurringLabel}/month
                      </strong>{' '}
                      autopay after 30 days
                    </span>
                  </p>

                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300">
                    {plan.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-700 dark:bg-navy-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              <span>
                {selectedPlan.name}: {selectedPlan.introLabel} today →{' '}
                {selectedPlan.recurringLabel}/month autopay after 30 days
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Verified server-side with HMAC-SHA256. Cancel anytime before renewal. Review{' '}
              <Link to="/terms" className="underline hover:text-slate-900 dark:hover:text-white">
                Terms
              </Link>{' '}
              and{' '}
              <Link to="/refunds" className="underline hover:text-slate-900 dark:hover:text-white">
                Refund Policy
              </Link>
              .
            </p>
          </div>

          <Button
            type="button"
            onClick={handleStartSubscription}
            loading={loading}
            disabled={!keyId}
            className="shrink-0"
          >
            Start Autopay · {selectedPlan.introLabel} today
          </Button>
        </div>

        {/* Starter vs Pro Comparison */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-navy-800 dark:text-slate-300">
                <th className="px-4 py-2.5 font-semibold">Feature</th>
                <th className="px-4 py-2.5 text-center font-semibold">
                  Starter (₹99 → ₹999/mo)
                </th>
                <th className="px-4 py-2.5 text-center font-semibold">
                  Pro (₹99 → ₹2,999/mo)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label}>
                  <td className="px-4 py-2 text-slate-700 dark:text-slate-300">
                    {row.label}
                  </td>
                  <td className="px-4 py-2 text-center">
                    {typeof row.starter === 'boolean' ? (
                      row.starter ? (
                        <Check className="mx-auto h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Minus className="mx-auto h-3.5 w-3.5 text-slate-300" />
                      )
                    ) : (
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {row.starter}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-center">
                    {typeof row.pro === 'boolean' ? (
                      row.pro ? (
                        <Check className="mx-auto h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Minus className="mx-auto h-3.5 w-3.5 text-slate-300" />
                      )
                    ) : (
                      <span className="font-medium text-slate-900 dark:text-white">
                        {row.pro}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
