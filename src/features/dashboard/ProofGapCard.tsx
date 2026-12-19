import { Check, Copy, Download, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonVariants } from '../../components/ui/buttonVariants'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import {
  buildTrustSnapshotMarkdown,
  type ProofGapAnalysis,
} from '../../lib/proofGap'

function getScoreTone(score: number): 'success' | 'warning' | 'neutral' {
  if (score >= 75) return 'success'
  if (score >= 40) return 'warning'
  return 'neutral'
}

export function ProofGapCard({
  organizationName,
  evidenceCount,
  questionnaireCount,
  analysis,
  loading,
}: {
  organizationName: string
  evidenceCount: number
  questionnaireCount: number
  analysis: ProofGapAnalysis
  loading: boolean
}) {
  const [copied, setCopied] = useState(false)

  const handleCopySnapshot = async () => {
    const markdown = buildTrustSnapshotMarkdown({
      organizationName,
      evidenceCount,
      questionnaireCount,
      analysis,
    })
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback if clipboard API is unavailable
    }
  }

  const handleDownloadSnapshot = () => {
    const markdown = buildTrustSnapshotMarkdown({
      organizationName,
      evidenceCount,
      questionnaireCount,
      analysis,
    })
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-trust-snapshot.md`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="mb-6 border-slate-200/90 bg-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-600" />
            <CardTitle>ProofGap Readiness Engine</CardTitle>
            <Badge tone={getScoreTone(analysis.readinessScore)}>
              {loading ? 'Analyzing…' : `${analysis.readinessScore}% Ready`}
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Live evidence-gap breakdown across your buyer questionnaires. Pinpoints which single security document to upload next.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCopySnapshot}
            disabled={loading || analysis.totalQuestions === 0}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Trust Snapshot</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleDownloadSnapshot}
            disabled={loading || analysis.totalQuestions === 0}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export .md</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
            <Spinner />
            <span>Computing domain evidence coverage...</span>
          </div>
        ) : analysis.totalQuestions === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-600">
              Import your first customer security questionnaire to unlock domain-level gap scoring and buyer-ready Trust Snapshots.
            </p>
            <Link
              to="/questionnaires"
              className={buttonVariants({ size: 'sm' })}
            >
              Import questionnaire
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  Overall evidence-backed readiness
                </span>
                <span className="font-mono text-slate-600">
                  {analysis.approvedCount} approved · {analysis.pendingCount}{' '}
                  pending · {analysis.missingEvidenceCount} gaps
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-slate-900 transition-all duration-300"
                  style={{ width: `${analysis.readinessScore}%` }}
                />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {analysis.domains.slice(0, 6).map((domain) => (
                <div
                  key={domain.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {domain.label}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-600">
                      {domain.coveragePercent}%
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={
                        domain.missingEvidence > 0
                          ? 'h-full rounded-full bg-amber-500'
                          : 'h-full rounded-full bg-emerald-600'
                      }
                      style={{ width: `${domain.coveragePercent}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500">
                      {domain.approved}/{domain.total} approved
                    </span>
                    {domain.missingEvidence > 0 ? (
                      <span className="font-medium text-amber-700">
                        {domain.missingEvidence} missing proof
                      </span>
                    ) : (
                      <span className="font-medium text-emerald-700">
                        No open gaps
                      </span>
                    )}
                  </div>

                  {domain.missingEvidence > 0 && (
                    <p className="mt-1.5 truncate text-[11px] text-slate-500">
                      Upload next: <span className="text-slate-700">{domain.suggestedEvidence}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
