import {
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  PauseCircle,
  PlayCircle,
  Receipt,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge, type BadgeTone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { useToast } from '../../hooks/useToast'
import { cn, formatDate } from '../../lib/utils'
import {
  cancelRazorpaySubscription,
  changeSubscriptionPlan,
  createRazorpaySubscription,
  ensureRazorpayScriptLoaded,
  getBillingStatus,
  getRazorpayKeyId,
  pauseOrResumeSubscription,
  verifyRazorpaySubscription,
  type BillingPlanId,
  type OrganizationBillingStatus,
  type PaidBillingPlanId,
} from '../../services/billingService'
import type { Organization } from '../../types/domain'

interface PlanDefinition {
  id: 'free' | PaidBillingPlanId
  name: string
  introLabel: string
  recurringLabel: string
  aiQuotaLabel: string
  description: string
  features: string[]
  recommended?: boolean
}

const PLAN_OPTIONS: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Free',
    introLabel: '₹0',
    recurringLabel: '₹0',
    aiQuotaLabel: '15 AI answers / month',
    description: 'Try ProofDesk with your team and answer your first security reviews.',
    features: [
      'Up to 2 workspace members',
      'Up to 3 security questionnaires',
      '15 Server AI answers / month',
      'Excel & Markdown report exports',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    introLabel: '₹99',
    recurringLabel: '₹999',
    aiQuotaLabel: '250 AI answers / month',
    description: 'For growing B2B software teams handling customer diligence.',
    recommended: true,
    features: [
      'Up to 10 workspace members',
      'Up to 25 security questionnaires',
      '250 Server AI answers / month',
      'ProofGap Engine & Reusable Answer Vault',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    introLabel: '₹99',
    recurringLabel: '₹2,999',
    aiQuotaLabel: 'Unlimited AI answers',
    description: 'For scaling SaaS teams with frequent enterprise security audits.',
    features: [
      'Unlimited workspace members',
      'Unlimited security questionnaires',
      'Unlimited Server AI answers',
      'Priority email support',
    ],
  },
]

const STATUS_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'success' },
  authenticated: { label: 'Authenticated', tone: 'info' },
  created: { label: 'Pending checkout', tone: 'info' },
  pending: { label: 'Payment pending', tone: 'warning' },
  paused: { label: 'Paused', tone: 'warning' },
  halted: { label: 'Halted', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  completed: { label: 'Completed', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'danger' },
}

function formatInrFromPaise(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN')}`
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
  isOwner = true,
}: {
  organization: Organization | null
  userEmail?: string
  isOwner?: boolean
}) {
  const { pushToast } = useToast()
  const [selectedPlanId, setSelectedPlanId] =
    useState<PaidBillingPlanId>('pro')
  const [billingState, setBillingState] =
    useState<OrganizationBillingStatus | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const outcomeHandledRef = useRef(false)
  const keyId = getRazorpayKeyId()

  const orgId = organization?.id ?? ''
  const loadBilling = useCallback(async () => {
    if (!orgId) {
      setBillingState(null)
      return
    }
    setLoadingStatus(true)
    try {
      const data = await getBillingStatus(orgId)
      setBillingState(data)
    } catch {
      // Keep UI functional on Free defaults if server status is temporarily unavailable.
    } finally {
      setLoadingStatus(false)
    }
  }, [orgId])

  useEffect(() => {
    if (!orgId) return
    let cancelled = false
    getBillingStatus(orgId)
      .then((data) => {
        if (!cancelled) setBillingState(data)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [orgId])

  const effectivePlan: BillingPlanId = billingState?.effectivePlan ?? 'free'
  const normalizedEffective =
    effectivePlan === 'starter' ? 'pro' : effectivePlan
  const activeSub = billingState?.subscription ?? null
  const subStatusMeta = activeSub
    ? (STATUS_BADGE[activeSub.status] ?? {
        label: activeSub.status,
        tone: 'neutral' as BadgeTone,
      })
    : { label: 'Free tier', tone: 'neutral' as BadgeTone }

  const aiUsed = billingState?.aiUsedThisMonth ?? 0
  const aiLimit = billingState?.aiMonthlyLimit ?? 15
  const aiPercent =
    aiLimit === null
      ? 100
      : Math.min(100, Math.round((aiUsed / Math.max(1, aiLimit)) * 100))

  const selectedPlan =
    PLAN_OPTIONS.find((p) => p.id === selectedPlanId) ?? PLAN_OPTIONS[1]

  const startRazorpayCheckout = async (planId: PaidBillingPlanId) => {
    if (!organization?.id) {
      setError('Select or create an organization first.')
      return
    }
    if (!keyId) {
      setError('Billing public key is not configured for this environment.')
      return
    }

    setError(null)
    setNotice(null)
    setActionLoading(true)
    outcomeHandledRef.current = false

    const targetPlan =
      PLAN_OPTIONS.find((p) => p.id === planId) ?? PLAN_OPTIONS[1]

    try {
      await ensureRazorpayScriptLoaded()

      if (typeof window.Razorpay !== 'function') {
        throw new Error('Payment checkout is unavailable in this browser.')
      }

      const subscription = await createRazorpaySubscription({
        plan_id: planId,
        organization_id: organization.id,
        organization_name: organization.name,
        customer_email: userEmail,
      })

      const checkout = new window.Razorpay({
        key: keyId,
        subscription_id: subscription.subscription_id,
        name: 'ProofDesk',
        description: `${targetPlan.name} — ₹99 today, then ${targetPlan.recurringLabel}/month autopay`,
        prefill: {
          name: organization.name,
          email: userEmail,
        },
        theme: {
          color: '#080D1B',
        },
        modal: {
          ondismiss: () => {
            if (!outcomeHandledRef.current) {
              setNotice('Subscription checkout closed before authorization.')
              pushToast({
                tone: 'info',
                title: 'Checkout cancelled',
                description: 'No payment was charged.',
              })
              setActionLoading(false)
            }
          },
        },
        handler: async (result) => {
          outcomeHandledRef.current = true
          try {
            if (!result.razorpay_subscription_id) {
              throw new Error(
                'Subscription reference was missing from callback.',
              )
            }

            await verifyRazorpaySubscription({
              organization_id: organization.id,
              razorpay_payment_id: result.razorpay_payment_id,
              razorpay_subscription_id: result.razorpay_subscription_id,
              razorpay_signature: result.razorpay_signature,
            })

            const nextChargeDate = formatRenewalDate(
              subscription.next_charge_at,
            )
            setNotice(
              `${targetPlan.name} activated! ₹99 intro verified. Next charge ${targetPlan.recurringLabel} on ${nextChargeDate}.`,
            )
            pushToast({
              tone: 'success',
              title: `${targetPlan.name} autopay active`,
              description: `₹99 intro verified. Next renewal ${nextChargeDate}.`,
            })
            await loadBilling()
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
            setActionLoading(false)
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
        setActionLoading(false)
      })

      checkout.open()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to start subscription checkout.',
      )
      setActionLoading(false)
    }
  }

  const handlePlanSwitch = async (targetPlan: 'free' | PaidBillingPlanId) => {
    if (!organization?.id || !isOwner) return
    setError(null)
    setNotice(null)

    if (targetPlan === 'free') {
      if (
        !activeSub ||
        !['active', 'authenticated', 'paused'].includes(activeSub.status)
      ) {
        setNotice('Workspace is already on the Free plan.')
        return
      }
      setActionLoading(true)
      try {
        await changeSubscriptionPlan(organization.id, 'free')
        setNotice(
          'Downgrade scheduled: your paid subscription will cancel at the end of the current billing cycle.',
        )
        await loadBilling()
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to downgrade plan.',
        )
      } finally {
        setActionLoading(false)
      }
      return
    }

    if (
      activeSub &&
      ['active', 'authenticated'].includes(activeSub.status)
    ) {
      setActionLoading(true)
      try {
        const res = await changeSubscriptionPlan(organization.id, targetPlan)
        if (res.requires_checkout) {
          setActionLoading(false)
          await startRazorpayCheckout(targetPlan)
          return
        }
        setNotice(`Plan updated to ${targetPlan.toUpperCase()}.`)
        pushToast({
          tone: 'success',
          title: 'Plan updated',
          description: `Switched workspace to ${targetPlan.toUpperCase()}.`,
        })
        await loadBilling()
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to switch plan.',
        )
      } finally {
        setActionLoading(false)
      }
      return
    }

    setSelectedPlanId(targetPlan)
    await startRazorpayCheckout(targetPlan)
  }

  const handleCancelSubscription = async (cancelAtCycleEnd: boolean) => {
    if (!organization?.id || !isOwner) return
    setActionLoading(true)
    setError(null)
    setNotice(null)
    try {
      await cancelRazorpaySubscription(organization.id, cancelAtCycleEnd)
      setNotice(
        cancelAtCycleEnd
          ? 'Cancellation scheduled at the end of your current billing period.'
          : 'Subscription cancelled immediately. Workspace reverted to Free tier.',
      )
      await loadBilling()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to cancel subscription.',
      )
    } finally {
      setActionLoading(false)
    }
  }

  const handlePauseResume = async (action: 'pause' | 'resume') => {
    if (!organization?.id || !isOwner) return
    setActionLoading(true)
    setError(null)
    setNotice(null)
    try {
      await pauseOrResumeSubscription(organization.id, action)
      setNotice(
        action === 'pause'
          ? 'Subscription paused. Workspace temporarily uses Free limits.'
          : 'Subscription resumed and active.',
      )
      await loadBilling()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to ${action} subscription.`,
      )
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-neu-accent" />
            <CardTitle>Subscription, AI Quotas &amp; Billing</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={subStatusMeta.tone}>
              {normalizedEffective.toUpperCase()} · {subStatusMeta.label}
            </Badge>
            {activeSub?.cancel_at_cycle_end && (
              <Badge tone="warning">Cancels at period end</Badge>
            )}
            <button
              type="button"
              onClick={() => void loadBilling()}
              disabled={loadingStatus}
              aria-label="Refresh billing status"
              className="button !min-h-8 !min-w-8 !p-0"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', loadingStatus && 'animate-spin')}
              />
            </button>
          </div>
        </div>
        <CardDescription>
          Server-verified Razorpay autopay subscriptions with automatic webhook sync, AI answer quotas, and billing history.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="info">{notice}</Alert>}
        {!isOwner && (
          <Alert tone="info">
            You are a workspace member. Only organization owners can upgrade, downgrade, or cancel subscriptions.
          </Alert>
        )}

        {/* Current Plan & Monthly AI Usage Meter */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="inset space-y-2 !p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-neu-heading">
                <Sparkles className="h-3.5 w-3.5 text-neu-accent" />
                <span>Monthly AI Answer Usage</span>
              </span>
              <span className="font-mono text-xs font-semibold text-neu-heading">
                {aiLimit === null
                  ? `${aiUsed} / Unlimited`
                  : `${aiUsed} / ${aiLimit}`}
              </span>
            </div>
            <div className="progress">
              <div
                className="progress__fill"
                style={{ width: `${aiPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-neu-text">
              {aiLimit === null
                ? 'Business plan includes unlimited evidence-grounded Server AI answers.'
                : `Resets monthly (${billingState?.periodMonth ?? 'current month'}). Enforced server-side per organization.`}
            </p>
          </div>

          <div className="inset flex flex-col justify-between gap-2 !p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-neu-heading">
                <CalendarClock className="h-3.5 w-3.5 text-neu-accent" />
                <span>Renewal &amp; Mandate Status</span>
              </span>
              <Badge tone={subStatusMeta.tone}>{subStatusMeta.label}</Badge>
            </div>
            {activeSub ? (
              <div className="space-y-1 text-[11px] text-neu-text">
                <p>
                  Subscription ID:{' '}
                  <span className="font-mono text-neu-heading">
                    {activeSub.razorpay_subscription_id}
                  </span>
                </p>
                {activeSub.current_period_end && (
                  <p>
                    Current period ends:{' '}
                    <strong className="text-neu-heading">
                      {formatDate(activeSub.current_period_end)}
                    </strong>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-neu-text">
                Currently on the Free plan (no active autopay mandate). Upgrade anytime below.
              </p>
            )}
          </div>
        </div>

        {/* Free / Pro / Business Plans */}
        <div className="grid gap-4 md:grid-cols-3">
          {PLAN_OPTIONS.map((plan) => {
            const isCurrent = normalizedEffective === plan.id
            const isSelected = selectedPlanId === plan.id
            return (
              <div
                key={plan.id}
                className={cn(
                  'flex flex-col justify-between rounded-2xl p-5 transition-all',
                  isCurrent || isSelected
                    ? 'inset ring-2 ring-neu-accent'
                    : 'card !p-5',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-neu-heading">
                      {plan.name}
                    </span>
                    {isCurrent ? (
                      <Badge tone="success">Current</Badge>
                    ) : plan.recommended ? (
                      <Badge tone="info">Popular</Badge>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl font-semibold tracking-tight text-neu-heading">
                      {plan.introLabel}
                    </span>
                    <span className="text-[11px] font-medium text-neu-text">
                      {plan.id === 'free' ? 'forever' : 'first month'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-neu-text">
                    {plan.id === 'free' ? (
                      <span>{plan.aiQuotaLabel}</span>
                    ) : (
                      <span>
                        Then{' '}
                        <strong className="text-neu-heading">
                          {plan.recurringLabel}/mo
                        </strong>{' '}
                        · {plan.aiQuotaLabel}
                      </span>
                    )}
                  </p>

                  <p className="mt-2.5 text-xs text-neu-text">
                    {plan.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-neu-dark/30 pt-3">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-xs text-neu-text"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5">
                  <Button
                    type="button"
                    size="sm"
                    variant={plan.id === 'pro' ? 'primary' : 'secondary'}
                    className="w-full"
                    disabled={
                      !isOwner ||
                      actionLoading ||
                      isCurrent ||
                      (plan.id !== 'free' && !keyId)
                    }
                    onClick={() => void handlePlanSwitch(plan.id)}
                  >
                    {isCurrent
                      ? 'Current plan'
                      : plan.id === 'free'
                        ? 'Downgrade to Free'
                        : activeSub &&
                            ['active', 'authenticated'].includes(
                              activeSub.status,
                            )
                          ? `Switch to ${plan.name}`
                          : `Start ${plan.name} · ₹99`}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Subscription Cancellation & Pause/Resume Controls */}
        {isOwner &&
          activeSub &&
          ['active', 'authenticated', 'paused'].includes(activeSub.status) && (
            <div className="inset flex flex-col gap-3 !px-4 !py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5 text-xs text-neu-text">
                <div className="flex items-center gap-1.5 font-semibold text-neu-heading">
                  <Lock className="h-3.5 w-3.5 text-neu-accent" />
                  <span>Cancellation &amp; Renewal Controls</span>
                </div>
                <p className="text-[11px]">
                  Pause autopay temporarily or cancel at period end without losing access until renewal.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeSub.status === 'paused' ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={actionLoading}
                    onClick={() => void handlePauseResume('resume')}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span>Resume autopay</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={actionLoading}
                    onClick={() => void handlePauseResume('pause')}
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </Button>
                )}

                {!activeSub.cancel_at_cycle_end && (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    loading={actionLoading}
                    onClick={() => void handleCancelSubscription(true)}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel at period end</span>
                  </Button>
                )}
              </div>
            </div>
          )}

        {/* Legal & Security Footer */}
        <p className="text-[11px] text-neu-text">
          {selectedPlan.name}: {selectedPlan.introLabel} today →{' '}
          {selectedPlan.recurringLabel}/month autopay after 30 days. Verified server-side with HMAC-SHA256. Review{' '}
          <Link to="/terms" className="underline hover:text-neu-heading">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/refunds" className="underline hover:text-neu-heading">
            Refund Policy
          </Link>
          .
        </p>

        {/* Billing History & Invoices */}
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-neu-heading">
            <Receipt className="h-3.5 w-3.5 text-neu-accent" />
            <span>Billing History &amp; Invoices</span>
          </div>

          {!billingState?.invoices || billingState.invoices.length === 0 ? (
            <div className="inset !p-4 text-xs text-neu-text">
              No invoices recorded yet for this organization. Verified payments and monthly renewals appear here automatically.
            </div>
          ) : (
            <div className="inset overflow-x-auto !p-0">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neu-dark/30 text-neu-heading">
                    <th className="px-4 py-2.5 font-semibold">Date</th>
                    <th className="px-4 py-2.5 font-semibold">Description</th>
                    <th className="px-4 py-2.5 font-semibold">Amount</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Invoice
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neu-dark/20">
                  {billingState.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 whitespace-nowrap text-neu-text">
                        {formatDate(inv.paid_at ?? inv.created_at)}
                      </td>
                      <td className="px-4 py-2.5 text-neu-heading">
                        {inv.description ?? `${inv.plan_id.toUpperCase()} plan`}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-neu-heading">
                        {formatInrFromPaise(inv.amount_paise)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          tone={
                            inv.status === 'paid'
                              ? 'success'
                              : inv.status === 'failed'
                                ? 'danger'
                                : 'neutral'
                          }
                        >
                          {inv.status === 'paid' && (
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                          )}
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {inv.invoice_url ? (
                          <a
                            href={inv.invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-neu-accent hover:underline"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="font-mono text-[11px] text-neu-text">
                            {inv.razorpay_payment_id ?? '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
