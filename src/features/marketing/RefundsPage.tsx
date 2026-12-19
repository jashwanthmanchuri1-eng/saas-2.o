import { LegalLayout } from './LegalLayout'

export function RefundsPage() {
  return (
    <LegalLayout
      title="Refund & Support Policy"
      updatedAt="December 19, 2026"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">1. Introductory Month &amp; Autopay</h2>
        <p>
          New subscriptions begin with a <strong>₹99 introductory first month</strong> granting 30 days of workspace access. After 30 days, Razorpay Autopay renews automatically at <strong>₹999/month</strong> (Starter) or <strong>₹2,999/month</strong> (Pro) unless cancelled prior to renewal.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">2. Cancellation &amp; Refund Eligibility</h2>
        <p>
          You may cancel your autopay mandate anytime before the next billing date through your UPI/card mandate app or by emailing <strong>contactkhronax@khronax.online</strong>. Duplicate charges or verified billing errors are refunded within <strong>5–7 business days</strong>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">3. Support Contact</h2>
        <p>
          For billing questions, receipts, or refund requests, email <strong>contactkhronax@khronax.online</strong> with your workspace email address, Razorpay Order ID, and Payment ID.
        </p>
      </section>
    </LegalLayout>
  )
}
