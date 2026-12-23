import { requireSupabaseClient } from '../lib/supabase'
import type {
  RazorpayPaymentSuccessResponse,
  RazorpaySubscriptionSuccessResponse,
} from '../types/razorpay'

const RAZORPAY_CHECKOUT_SCRIPT_URL =
  'https://checkout.razorpay.com/v1/checkout.js'

export type BillingPlanId = 'free' | 'starter' | 'pro' | 'business'
export type PaidBillingPlanId = 'pro' | 'business'

export interface CreateSubscriptionRequest {
  plan_id: PaidBillingPlanId
  organization_id: string
  organization_name?: string
  customer_email?: string
}

export interface CreateSubscriptionResponse {
  subscription_id: string
  plan_id: BillingPlanId
  plan_name: string
  intro_amount: number
  recurring_amount: number
  currency: string
  next_charge_at: number
}

export interface VerifySubscriptionResponse {
  verified: boolean
  payment_id: string
  subscription_id: string
  plan_id?: BillingPlanId
  status?: string
}

export interface BillingInvoiceRecord {
  id: string
  razorpay_subscription_id: string | null
  razorpay_payment_id: string | null
  razorpay_invoice_id: string | null
  plan_id: BillingPlanId
  amount_paise: number
  currency: string
  status: 'paid' | 'failed' | 'issued' | 'refunded'
  description: string | null
  invoice_url: string | null
  paid_at: string | null
  created_at: string
}

export interface OrganizationBillingStatus {
  effectivePlan: BillingPlanId
  subscription: {
    plan_id: BillingPlanId
    status: string
    razorpay_subscription_id: string
    intro_amount_paise: number
    recurring_amount_paise: number
    currency: string
    current_period_start: string | null
    current_period_end: string | null
    cancel_at_cycle_end?: boolean
    updated_at: string
  } | null
  aiUsedThisMonth: number
  aiMonthlyLimit: number | null
  periodMonth: string
  invoices: BillingInvoiceRecord[]
}

export interface CreateOrderRequest {
  amount: number
  currency?: string
  receipt?: string
}

export interface CreateOrderResponse {
  order_id: string
  amount: number
  currency: string
}

export interface VerifyPaymentResponse {
  verified: boolean
  order_id: string
  payment_id: string
}

interface ApiErrorPayload {
  error?: string
}

export function getRazorpayKeyId(): string | null {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID?.trim()
  return keyId && keyId.length > 0 ? keyId : null
}

async function getAccessToken(): Promise<string> {
  const supabase = requireSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sign in required to manage workspace billing.')
  }
  return session.access_token
}

async function readErrorMessage(
  response: Response,
  fallbackMessage: string,
): Promise<string> {
  try {
    const payload = (await response.json()) as ApiErrorPayload
    if (payload?.error && payload.error.trim().length > 0) {
      return payload.error
    }
  } catch {
    // Ignore non-JSON error responses and fall back to status text.
  }
  return fallbackMessage
}

export async function getBillingStatus(
  organizationId: string,
): Promise<OrganizationBillingStatus> {
  const token = await getAccessToken()
  const response = await fetch(
    `/api/billing/status?organization_id=${encodeURIComponent(organizationId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  )

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Unable to load billing status (${response.status}).`,
      ),
    )
  }

  return (await response.json()) as OrganizationBillingStatus
}

export async function createRazorpaySubscription(
  input: CreateSubscriptionRequest,
): Promise<CreateSubscriptionResponse> {
  const token = await getAccessToken()
  const response = await fetch('/api/create-subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Subscription setup failed with status ${response.status}.`,
      ),
    )
  }

  return (await response.json()) as CreateSubscriptionResponse
}

export async function verifyRazorpaySubscription(
  payload: RazorpaySubscriptionSuccessResponse & { organization_id: string },
): Promise<VerifySubscriptionResponse> {
  const token = await getAccessToken()
  const response = await fetch('/api/verify-subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Subscription verification failed with status ${response.status}.`,
      ),
    )
  }

  const data = (await response.json()) as VerifySubscriptionResponse
  if (!data.verified) {
    throw new Error('Subscription mandate verification did not succeed.')
  }

  return data
}

export async function cancelRazorpaySubscription(
  organizationId: string,
  cancelAtCycleEnd = true,
): Promise<{ cancelled: boolean; cancel_at_cycle_end: boolean; status: string }> {
  const token = await getAccessToken()
  const response = await fetch('/api/subscription/cancel', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      organization_id: organizationId,
      cancel_at_cycle_end: cancelAtCycleEnd,
    }),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, 'Unable to cancel subscription.'),
    )
  }

  return (await response.json()) as {
    cancelled: boolean
    cancel_at_cycle_end: boolean
    status: string
  }
}

export async function pauseOrResumeSubscription(
  organizationId: string,
  action: 'pause' | 'resume',
): Promise<{ status: string }> {
  const token = await getAccessToken()
  const response = await fetch(`/api/subscription/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ organization_id: organizationId }),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Unable to ${action} subscription.`),
    )
  }

  return (await response.json()) as { status: string }
}

export async function changeSubscriptionPlan(
  organizationId: string,
  planId: BillingPlanId,
): Promise<{ requires_checkout?: boolean; plan_id: BillingPlanId; status?: string }> {
  const token = await getAccessToken()
  const response = await fetch('/api/subscription/change-plan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ organization_id: organizationId, plan_id: planId }),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, 'Unable to change subscription plan.'),
    )
  }

  return (await response.json()) as {
    requires_checkout?: boolean
    plan_id: BillingPlanId
    status?: string
  }
}

export async function createRazorpayOrder(
  input: CreateOrderRequest,
): Promise<CreateOrderResponse> {
  const token = await getAccessToken()
  const response = await fetch('/api/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amount: input.amount,
      currency: input.currency ?? 'INR',
      receipt: input.receipt,
    }),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Order creation failed with status ${response.status}.`,
      ),
    )
  }

  return (await response.json()) as CreateOrderResponse
}

export async function verifyRazorpayPayment(
  payload: RazorpayPaymentSuccessResponse,
): Promise<VerifyPaymentResponse> {
  const token = await getAccessToken()
  const response = await fetch('/api/verify-payment', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Payment verification failed with status ${response.status}.`,
      ),
    )
  }

  const data = (await response.json()) as VerifyPaymentResponse
  if (!data.verified) {
    throw new Error('Payment signature verification did not succeed.')
  }

  return data
}

export function ensureRazorpayScriptLoaded(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(
      new Error('Razorpay checkout can only load in a browser.'),
    )
  }

  if (typeof window.Razorpay === 'function') {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`,
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Razorpay Checkout script.')),
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error('Failed to load Razorpay Checkout script.'))
    document.head.appendChild(script)
  })
}
