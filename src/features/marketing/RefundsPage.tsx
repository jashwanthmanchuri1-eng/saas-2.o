import { LegalLayout } from './LegalLayout'

export function RefundsPage() {
  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      updatedAt="December 19, 2026"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">1. Introductory Trial Charge</h2>
        <p>
          New subscriptions begin with a <strong>₹19 introductory fee</strong> granting 30 days of workspace access. Recurring monthly billing begins 30 days after subscription authorization.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">2. Autopay Cancellation</h2>
        <p>
          You may cancel your Razorpay Autopay subscription at any time before your next scheduled renewal date through your UPI/card mandate app or by contacting <strong>billing@khronax.online</strong>. Cancellation stops all future recurring charges while keeping access active through the end of the current paid period.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">3. Refund Eligibility</h2>
        <p>
          Duplicate charges or erroneous billing will be refunded in full to the original payment method within <strong>5–7 business days</strong> upon verification. Monthly renewal fees already billed for an active period are generally non-refundable unless required by applicable law.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">4. Support</h2>
        <p>
          To request a refund review or mandate cancellation assistance, email <strong>billing@khronax.online</strong> with your Razorpay Payment ID or Subscription ID.
        </p>
      </section>
    </LegalLayout>
  )
}
