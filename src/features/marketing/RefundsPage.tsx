import { LegalLayout } from './LegalLayout'

export function RefundsPage() {
  return (
    <LegalLayout
      title="Refund & Support Policy"
      updatedAt="December 19, 2026"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">1. One-Time Purchase Model</h2>
        <p>
          ProofDesk Starter (<strong>₹999</strong>) and ProofDesk Pro (<strong>₹2,999</strong>) are <strong>one-time payments</strong> with no recurring charges. You will not be billed again automatically after purchase.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">2. Refund Eligibility</h2>
        <p>
          Duplicate charges, accidental double payments, or verified technical billing errors will be refunded in full to the original payment method within <strong>5–7 business days</strong> upon review. For other refund requests, please contact support within 7 days of purchase with your Razorpay Payment ID and Order ID.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">3. Support Contact</h2>
        <p>
          For billing questions, receipts, or refund requests, email <strong>billing@khronax.online</strong> with your workspace email address, Razorpay Order ID, and Payment ID.
        </p>
      </section>
    </LegalLayout>
  )
}
