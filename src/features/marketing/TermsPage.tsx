import { LegalLayout } from './LegalLayout'

export function TermsPage() {
  return (
    <LegalLayout title="Terms of Service" updatedAt="December 19, 2026">
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">1. Acceptance of Terms</h2>
        <p>
          By accessing or using ProofDesk (operated under Khronax at <strong>khronax.online</strong>), you agree to be bound by these Terms of Service. If you are using ProofDesk on behalf of an organization, you represent that you have authority to bind that organization.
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
        <h2 className="text-base font-semibold text-slate-900">4. One-Time Plan Pricing & Payment</h2>
        <p>
          Paid plans are offered as <strong>one-time payments</strong> processed via Razorpay: <strong>₹999</strong> for ProofDesk Starter and <strong>₹2,999</strong> for ProofDesk Pro. There are no recurring billing charges or automatic renewals for these one-time plans. All prices are in INR.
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
