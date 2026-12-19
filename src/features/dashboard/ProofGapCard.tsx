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
    <Card className="mb-6">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="chip !h-8 !w-8 !rounded-xl">
              <Sparkles className="h-4 w-4" />
            </span>
            <CardTitle>ProofGap Readiness Engine</CardTitle>
            <Badge tone={getScoreTone(analysis.readinessScore)}>
              {loading ? 'Analyzing…' : `${analysis.readinessScore}% Ready`}
            </Badge>
          </div>
          <CardDescription className="mt-1.5">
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
                <Check className="h-3.5 w-3.5" />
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
          <div className="flex items-center gap-2 py-4 text-xs text-neu-text">
            <Spinner />
            <span>Computing domain evidence coverage...</span>
          </div>
        ) : analysis.totalQuestions === 0 ? (
          <div className="inset flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-neu-text">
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
          <div className="space-y-5">
            {/* Overall Readiness Progress */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-neu-heading">
                  Overall evidence-backed readiness
                </span>
                <span className="font-mono text-[11px] text-neu-text">
                  {analysis.approvedCount} approved · {analysis.pendingCount}{' '}
                  pending · {analysis.missingEvidenceCount} gaps
                </span>
              </div>
              <div className="progress">
                <div
                  className="progress__fill transition-all duration-300"
                  style={{ width: `${analysis.readinessScore}%` }}
                />
              </div>
            </div>

            {/* Responsive Domain Grid: 1 col mobile -> 2 cols laptop -> 3 cols PC */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {analysis.domains.slice(0, 6).map((domain) => (
                <div key={domain.id} className="inset !p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-neu-heading">
                      {domain.label}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-neu-heading">
                      {domain.coveragePercent}%
                    </span>
                  </div>

                  <div className="progress mt-2.5">
                    <div
                      className="progress__fill"
                      style={{ width: `${domain.coveragePercent}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-neu-text">
                      {domain.approved}/{domain.total} approved
                    </span>
                    {domain.missingEvidence > 0 ? (
                      <span className="font-semibold text-amber-800">
                        {domain.missingEvidence} missing proof
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-800">
                        No open gaps
                      </span>
                    )}
                  </div>

                  {domain.missingEvidence > 0 && (
                    <p className="mt-1.5 truncate text-[11px] text-neu-text">
                      Upload next:{' '}
                      <span className="font-medium text-neu-heading">
                        {domain.suggestedEvidence}
                      </span>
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
