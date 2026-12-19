import { LegalLayout } from './LegalLayout'

export function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updatedAt="December 19, 2026">
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">1. Information We Collect</h2>
        <p>
          We collect account information (such as your email address and workspace name), organization membership records, questionnaire content, and private evidence files you voluntarily upload to ProofDesk.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">2. Tenant Isolation & Storage Security</h2>
        <p>
          ProofDesk enforces PostgreSQL Row Level Security (RLS) across organization-owned tables and stores uploaded evidence inside private storage buckets accessible only to authorized organization members via short-lived signed URLs.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">3. Payment Processing</h2>
        <p>
          Subscription payments and autopay mandates are processed securely by <strong>Razorpay</strong>. ProofDesk does not store raw card numbers, UPI PINs, or bank login credentials on its servers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">4. Use of Data</h2>
        <p>
          We do not sell your personal or organizational security data. Audit logs record non-sensitive operational events only and do not log raw document contents.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900">5. Contact</h2>
        <p>
          For privacy or data deletion requests, contact us through your ProofDesk organization administrator or via <strong>contactkhronax@khronax.online</strong>.
        </p>
      </section>
    </LegalLayout>
  )
}
