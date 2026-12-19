import {
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Receipt,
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
  createRazorpayOrder,
  ensureRazorpayScriptLoaded,
  getRazorpayKeyId,
  verifyRazorpayPayment,
  type BillingPlanId,
} from '../../services/billingService'
import type { Organization } from '../../types/domain'

interface OneTimePlan {
  id: BillingPlanId
  name: string
  priceLabel: string
  amountPaise: number
  description: string
  features: string[]
  recommended?: boolean
}

const PLAN_OPTIONS: OneTimePlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    priceLabel: '₹999',
    amountPaise: 99900,
    description: 'For small B2B teams responding to customer security reviews.',
    features: [
      'Up to 5 workspace members',
      'Up to 25 security questionnaires',
      'Private evidence vault & ProofGap Engine',
      'Reusable Answer Vault & Excel exports',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    priceLabel: '₹2,999',
    amountPaise: 299900,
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

interface SavedReceipt {
  planId: BillingPlanId
  planName: string
  priceLabel: string
  orderId: string
  paymentId: string
  purchasedAt: string
}

function receiptStorageKey(orgId?: string): string {
  return `proofdesk_receipts_${orgId ?? 'default'}`
}

function loadSavedReceipts(orgId?: string): SavedReceipt[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(receiptStorageKey(orgId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as SavedReceipt[]) : []
  } catch {
    return []
  }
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
  const [receipts, setReceipts] = useState<SavedReceipt[]>(() =>
    loadSavedReceipts(organization?.id),
  )
  const [latestConfirmation, setLatestConfirmation] =
    useState<SavedReceipt | null>(null)

  const outcomeHandledRef = useRef(false)

  const selectedPlan =
    PLAN_OPTIONS.find((plan) => plan.id === selectedPlanId) ?? PLAN_OPTIONS[0]

  const keyId = getRazorpayKeyId()

  const handlePurchase = async () => {
    setError(null)
    setNotice(null)
    setLatestConfirmation(null)

    if (!keyId) {
      setError('Payment key is not configured for this environment.')
      return
    }

    setLoading(true)
    outcomeHandledRef.current = false

    try {
      await ensureRazorpayScriptLoaded()

      if (typeof window.Razorpay !== 'function') {
        throw new Error('Payment checkout is unavailable in this browser.')
      }

      const receiptPrefix = organization ? organization.slug.slice(0, 16) : 'org'
      const order = await createRazorpayOrder({
        amount: selectedPlan.amountPaise,
        currency: 'INR',
        receipt: `${receiptPrefix}_${Date.now()}`.slice(0, 40),
      })

      const checkout = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'ProofDesk',
        description: `${selectedPlan.name} Plan — One-Time Payment`,
        order_id: order.order_id,
        prefill: {
          name: organization?.name,
          email: userEmail,
        },
        notes: {
          plan: selectedPlan.id,
          billing_type: 'one_time',
          ...(organization ? { organization_id: organization.id } : {}),
        },
        theme: {
          color: '#0b1220',
        },
        modal: {
          ondismiss: () => {
            if (!outcomeHandledRef.current) {
              setNotice('Checkout was closed before payment was completed.')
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
            if (!result.razorpay_order_id) {
              throw new Error('Order reference was missing from payment response.')
            }

            const verification = await verifyRazorpayPayment({
              razorpay_order_id: result.razorpay_order_id,
              razorpay_payment_id: result.razorpay_payment_id,
              razorpay_signature: result.razorpay_signature,
            })

            const receipt: SavedReceipt = {
              planId: selectedPlan.id,
              planName: selectedPlan.name,
              priceLabel: selectedPlan.priceLabel,
              orderId: verification.order_id,
              paymentId: verification.payment_id,
              purchasedAt: new Date().toISOString(),
            }

            const nextReceipts = [receipt, ...receipts]
            setReceipts(nextReceipts)
            setLatestConfirmation(receipt)
            window.localStorage.setItem(
              receiptStorageKey(organization?.id),
              JSON.stringify(nextReceipts),
            )

            pushToast({
              tone: 'success',
              title: `${selectedPlan.name} purchase verified`,
              description: `Order ${verification.order_id} confirmed.`,
            })
          } catch (verifyErr) {
            const msg =
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Payment verification failed.'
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
          failure?.error?.description ?? 'Payment could not be completed.'
        setError(description)
        pushToast({
          tone: 'error',
          title: 'Payment failed',
          description,
        })
        setLoading(false)
      })

      checkout.open()
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to start checkout.'
      setError(msg)
      setLoading(false)
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-slate-500" />
            <CardTitle>Plans & one-time purchase</CardTitle>
          </div>
          <Badge tone={latestConfirmation ? 'success' : 'neutral'}>
            {latestConfirmation ? 'Purchase verified' : 'One-time payment only'}
          </Badge>
        </div>
        <CardDescription>
          Pay once via Razorpay checkout. Neither plan has recurring fees or automatic renewals.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="info">{notice}</Alert>}
        {latestConfirmation && (
          <Alert tone="success">
            <div className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4" />
                {latestConfirmation.planName} ({latestConfirmation.priceLabel}{' '}
                one-time) confirmed
              </span>
              <span className="font-mono text-[11px]">
                Order ID: {latestConfirmation.orderId} · Payment ID:{' '}
                {latestConfirmation.paymentId}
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
                      {plan.priceLabel}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      One-time payment
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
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
                {selectedPlan.name}: {selectedPlan.priceLabel} one-time payment
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Verified server-side with HMAC-SHA256. Review{' '}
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
            onClick={handlePurchase}
            loading={loading}
            disabled={!keyId}
            className="shrink-0"
          >
            Pay {selectedPlan.priceLabel} (One-Time)
          </Button>
        </div>

        {/* Starter vs Pro Comparison */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-navy-800 dark:text-slate-300">
                <th className="px-4 py-2.5 font-semibold">Feature</th>
                <th className="px-4 py-2.5 text-center font-semibold">
                  Starter (₹999)
                </th>
                <th className="px-4 py-2.5 text-center font-semibold">
                  Pro (₹2,999)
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

        {/* Order History */}
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <Receipt className="h-3.5 w-3.5 text-slate-500" />
            <span>Verified purchase receipts (saved in this browser)</span>
          </div>
          {receipts.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              No one-time purchases recorded in this browser yet. Server-side invoice history requires an orders database table.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {receipts.map((item) => (
                <li
                  key={item.paymentId}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {item.planName} ({item.priceLabel})
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.orderId} · {item.paymentId}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(item.purchasedAt).toLocaleDateString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
