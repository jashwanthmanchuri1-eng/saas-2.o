import {
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
} from 'lucide-react'
import { useRef, useState } from 'react'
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

interface PlanOption {
  id: BillingPlanId
  name: string
  introLabel: string
  recurringLabel: string
  description: string
  features: string[]
  recommended?: boolean
}

const PLAN_OPTIONS: PlanOption[] = [
  {
    id: 'starter',
    name: 'ProofDesk Starter',
    introLabel: '₹19',
    recurringLabel: '₹999',
    description: 'For growing SaaS teams responding to enterprise security reviews.',
    features: [
      'Up to 5 workspace members',
      '25 security questionnaires / month',
      'Private encrypted evidence vault',
      'ProofGap Readiness Analyzer & exports',
    ],
  },
  {
    id: 'pro',
    name: 'ProofDesk Pro',
    introLabel: '₹19',
    recurringLabel: '₹2,999',
    description: 'For fast-scaling B2B software companies closing enterprise deals.',
    recommended: true,
    features: [
      'Unlimited workspace members',
      'Unlimited questionnaires & imports',
      'Priority evidence indexing & audit logs',
      'Executive Trust Snapshot reports',
    ],
  },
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
        description: `${selectedPlan.name} — ₹19 today, then ${selectedPlan.recurringLabel}/mo`,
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
              setNotice('Subscription authorization was cancelled before completion.')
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

            setVerifiedSub({
              ...verification,
              planName: selectedPlan.name,
              recurringLabel: selectedPlan.recurringLabel,
              nextChargeDate: formatRenewalDate(subscription.next_charge_at),
            })
          } catch (verifyErr) {
            setError(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Subscription verification failed.',
            )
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
            <CardTitle>Subscription & autopay billing</CardTitle>
          </div>
          <Badge tone={verifiedSub ? 'success' : 'info'}>
            {verifiedSub ? (
              'Autopay active'
            ) : (
              <span className="flex items-center gap-1">
                <RefreshCw className="h-3 w-3" />
                <span>₹19 intro month · Cancel anytime</span>
              </span>
            )}
          </Badge>
        </div>
        <CardDescription>
          Start today for <strong>₹19</strong> for your first 30 days. After one month, your selected plan automatically renews via UPI Autopay or card e-Mandate.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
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
                Today&apos;s intro charge: <strong>₹19</strong> · Next recurring charge:{' '}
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
                  'relative flex flex-col justify-between rounded-xl border p-5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900',
                  isSelected
                    ? 'border-slate-900 bg-slate-50/80 shadow-xs ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {plan.name}
                    </span>
                    {plan.recommended && (
                      <Badge tone="neutral">Most popular</Badge>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl font-semibold tracking-tight text-slate-900">
                      {plan.introLabel}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      for month 1
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Then <strong className="text-slate-800">{plan.recurringLabel}/month</strong> autopay after 30 days
                    </span>
                  </p>

                  <p className="mt-3 text-xs text-slate-600">
                    {plan.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-xs text-slate-700"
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

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-medium text-slate-900">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              <span>
                {selectedPlan.name}: {selectedPlan.introLabel} due today →{' '}
                {selectedPlan.recurringLabel}/mo after 1 month
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Secured with bank-grade HMAC signature verification. Cancel anytime before renewal.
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
      </CardContent>
    </Card>
  )
}
