import { ChevronDown, HelpCircle, Mail, MessageSquare } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/shared/PageHeader'
import { Button } from '../../components/ui/Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { Textarea } from '../../components/ui/Textarea'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { cn } from '../../lib/utils'

const HELP_FAQS = [
  {
    q: 'How do I import an Excel or CSV security questionnaire?',
    a: 'Open Questionnaires, switch to Import Excel / CSV, upload your .xlsx, .xls, or .csv file, map the Question and optional Section columns, preview valid rows, and click Create questionnaire.',
  },
  {
    q: 'How does the ProofGap Readiness Engine calculate my score?',
    a: 'It reads your actual organization questions and answers in Supabase. Approved answers count fully (1.0), drafted/pending answers count partially (0.4), and missing-evidence items count as 0. No synthetic data is ever injected.',
  },
  {
    q: 'How does the Reusable Answer Vault work?',
    a: 'Whenever you approve an answer in any questionnaire, it becomes searchable for future questionnaires in the same organization. Matching suggestions appear automatically in the editor and always require human review before approval.',
  },
  {
    q: 'How does the ₹99 starter subscription and autopay work?',
    a: 'You pay ₹99 today for your first 30 days of access. After one month, Razorpay autopay renews at ₹999/month for Starter or ₹2,999/month for Pro. You can cancel anytime before your renewal date.',
  },
  {
    q: 'How do I export a completed questionnaire?',
    a: 'Open any questionnaire detail page and click Export Excel. ProofDesk preserves original question ordering and includes answer status and linked evidence metadata.',
  },
]

export function HelpPage() {
  const { user } = useAuth()
  const { activeOrganization } = useOrganization()
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')

  const handleSupportSubmit = (event: FormEvent) => {
    event.preventDefault()
    const fullSubject = `[ProofDesk Support] ${subject.trim() || 'Workspace help'}`
    const body = [
      `Organization: ${activeOrganization?.name ?? 'N/A'}`,
      `Account Email: ${user?.email ?? 'N/A'}`,
      '',
      message.trim(),
    ].join('\n')
    window.location.href = `mailto:contactkhronax@khronax.online?subject=${encodeURIComponent(fullSubject)}&body=${encodeURIComponent(body)}`
  }

  const handleFeedbackSubmit = (event: FormEvent) => {
    event.preventDefault()
    const fullSubject = '[ProofDesk Feedback]'
    const body = [
      `Organization: ${activeOrganization?.name ?? 'N/A'}`,
      `Account Email: ${user?.email ?? 'N/A'}`,
      '',
      feedbackMessage.trim(),
    ].join('\n')
    window.location.href = `mailto:contactkhronax@khronax.online?subject=${encodeURIComponent(fullSubject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <div>
      <PageHeader
        title="Help & Support"
        description="Answers to common questions, legal policies, and direct email support."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* FAQ */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-slate-500" />
              <CardTitle>Frequently asked questions</CardTitle>
            </div>
            <CardDescription>
              Quick guides for managing evidence, questionnaires, and subscription autopay.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-neu-dark/30 p-0">
            {HELP_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-xs font-semibold text-neu-heading hover:bg-neu-pink/35"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-neu-text transition-transform',
                        isOpen && 'rotate-180',
                      )}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-xs leading-relaxed text-neu-text">
                      {item.a}
                    </p>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Support request */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-slate-500" />
              <CardTitle>Contact support</CardTitle>
            </div>
            <CardDescription>
              Opens your email client addressed to contactkhronax@khronax.online (no backend ticket database is configured).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSupportSubmit} className="space-y-4">
              <div>
                <Label htmlFor="support-subject">Subject</Label>
                <Input
                  id="support-subject"
                  placeholder="Billing receipt or technical question"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="support-message">Message</Label>
                <Textarea
                  id="support-message"
                  rows={4}
                  placeholder="Describe your question and include any Razorpay Order ID if relevant..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </div>
              <Button type="submit" size="sm">
                Open email draft
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Feedback */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-slate-500" />
              <CardTitle>Send product feedback</CardTitle>
            </div>
            <CardDescription>
              Suggest features or report UI issues directly via email.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <Label htmlFor="feedback-message">Feedback</Label>
                <Textarea
                  id="feedback-message"
                  rows={4}
                  placeholder="Tell us what would make ProofDesk more useful for your team..."
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </div>
              <Button type="submit" variant="secondary" size="sm">
                Email feedback
              </Button>
            </form>

            <div className="flex flex-wrap gap-4 border-t border-neu-dark/30 pt-4 text-xs text-neu-text">
              <a
                href="mailto:contactkhronax@khronax.online"
                className="font-semibold text-neu-heading hover:underline"
              >
                contactkhronax@khronax.online
              </a>
              <a
                href="https://www.instagram.com/mr_trying_to_be_extrovert_?lqvp=MWY4Y2dxbGF5NTExZg=="
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-neu-accent hover:underline"
              >
                Instagram
              </a>
              <Link to="/terms" className="hover:underline">
                Terms of Service
              </Link>
              <Link to="/privacy" className="hover:underline">
                Privacy Policy
              </Link>
              <Link to="/refunds" className="hover:underline">
                Refund Policy
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
