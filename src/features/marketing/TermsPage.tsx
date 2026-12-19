import { LegalLayout } from './LegalLayout'

export function TermsPage() {
  return (
    <LegalLayout title="Terms of Service" updatedAt="December 19, 2026">
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">1. Acceptance of Terms</h2>
        <p>
          By accessing or using ProofDesk (operated at <strong>khronax.online</strong>), you agree to be bound by these Terms of Service. If you are using ProofDesk on behalf of an organization, you represent that you have authority to bind that organization.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">2. Service Description</h2>
        <p>
          ProofDesk is a multi-tenant B2B software platform that enables organizations to store security documentation, manage and import security questionnaires, track evidence coverage, and export reviewed questionnaire responses. ProofDesk does not issue formal compliance certifications (such as SOC 2 or ISO 27001).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">3. Customer Responsibilities</h2>
        <p>
          You remain solely responsible for the accuracy, completeness, and legality of all documents uploaded and all answers approved and exported from ProofDesk. Answers should always be reviewed by authorized personnel before external submission.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">4. Subscriptions & Billing</h2>
        <p>
          Paid plans begin with a <strong>₹19 introductory first month</strong> and automatically renew monthly via Razorpay Autopay at the selected plan rate (<strong>₹999/month</strong> for Starter or <strong>₹2,999/month</strong> for Pro) unless cancelled before the next billing cycle. All prices are in INR unless otherwise specified.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">5. Account Security</h2>
        <p>
          You are responsible for safeguarding account credentials and managing organization member roles. Notify us immediately if you suspect unauthorized access to your workspace.
        </p>
      </section>
    </LegalLayout>
  )
}
