import type {
  RazorpayPaymentSuccessResponse,
  RazorpaySubscriptionSuccessResponse,
} from '../types/razorpay'

const RAZORPAY_CHECKOUT_SCRIPT_URL =
  'https://checkout.razorpay.com/v1/checkout.js'

export type BillingPlanId = 'starter' | 'pro'

export interface CreateSubscriptionRequest {
  plan_id: BillingPlanId
  organization_id?: string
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

export async function createRazorpaySubscription(
  input: CreateSubscriptionRequest,
): Promise<CreateSubscriptionResponse> {
  const response = await fetch('/api/create-subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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
  payload: RazorpaySubscriptionSuccessResponse,
): Promise<VerifySubscriptionResponse> {
  const response = await fetch('/api/verify-subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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

export async function createRazorpayOrder(
  input: CreateOrderRequest,
): Promise<CreateOrderResponse> {
  const response = await fetch('/api/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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
  const response = await fetch('/api/verify-payment', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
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
        () => reject(new Error('Failed to load checkout script.')),
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load checkout script.'))
    document.head.appendChild(script)
  })
}
