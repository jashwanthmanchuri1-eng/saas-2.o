export interface RazorpayPaymentSuccessResponse {
  razorpay_payment_id: string
  razorpay_order_id?: string
  razorpay_subscription_id?: string
  razorpay_signature: string
}

export interface RazorpaySubscriptionSuccessResponse {
  razorpay_payment_id: string
  razorpay_subscription_id: string
  razorpay_signature: string
}

export interface RazorpayPaymentFailedResponse {
  error: {
    code?: string
    description?: string
    source?: string
    step?: string
    reason?: string
  }
}

export interface RazorpayCheckoutOptions {
  key: string
  amount?: number
  currency?: string
  name: string
  description?: string
  order_id?: string
  subscription_id?: string
  handler: (response: RazorpayPaymentSuccessResponse) => void | Promise<void>
  prefill?: {
    name?: string
    email?: string
  }
  notes?: Record<string, string>
  theme?: {
    color?: string
  }
  modal?: {
    ondismiss?: () => void
  }
}

export interface RazorpayCheckoutInstance {
  open: () => void
  on: (
    event: 'payment.failed',
    handler: (response: RazorpayPaymentFailedResponse) => void,
  ) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance
  }

  interface ImportMetaEnv {
    readonly VITE_RAZORPAY_KEY_ID?: string
  }
}
