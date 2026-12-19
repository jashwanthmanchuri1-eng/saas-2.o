import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  CreditCard,
  FileText,
  HelpCircle,
  Plus,
  Search,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandWatermark } from '../../components/shared/BrandWatermark'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { buttonVariants } from '../../components/ui/buttonVariants'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { analyzeProofGaps } from '../../lib/proofGap'
import { formatDate } from '../../lib/utils'
import { listAuditLogs } from '../../services/auditService'
import { listEvidenceDocuments } from '../../services/evidenceService'
import {
  listOrganizationSecurityQuestions,
  listQuestionnaires,
  type OrganizationSecurityQuestion,
} from '../../services/questionnaireService'
import type {
  AuditLogEntry,
  EvidenceDocument,
  QuestionnaireSummary,
} from '../../types/domain'
import { ProofGapCard } from './ProofGapCard'

interface DashboardData {
  orgId: string
  evidence: EvidenceDocument[]
  questionnaires: QuestionnaireSummary[]
  securityQuestions: OrganizationSecurityQuestion[]
  auditLogs: AuditLogEntry[]
  error: string | null
}

export function DashboardPage() {
  const { user } = useAuth()
  const { activeOrganization, loading: orgLoading } = useOrganization()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dataState, setDataState] = useState<DashboardData>({
    orgId: '',
    evidence: [],
    questionnaires: [],
    securityQuestions: [],
    auditLogs: [],
    error: null,
  })

  const activeOrgId = activeOrganization?.id ?? ''

  useEffect(() => {
    if (!activeOrgId) return

    let cancelled = false

    Promise.all([
      listEvidenceDocuments(activeOrgId),
      listQuestionnaires(activeOrgId),
      listOrganizationSecurityQuestions(activeOrgId),
      listAuditLogs(activeOrgId, 8),
    ])
      .then(([docs, qList, secQuestions, logs]) => {
        if (cancelled) return
        setDataState({
          orgId: activeOrgId,
          evidence: docs,
          questionnaires: qList,
          securityQuestions: secQuestions,
          auditLogs: logs,
          error: null,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setDataState({
          orgId: activeOrgId,
          evidence: [],
          questionnaires: [],
          securityQuestions: [],
          auditLogs: [],
          error:
            err instanceof Error
              ? err.message
              : 'Failed to load dashboard data.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [activeOrgId])

  if (orgLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-neu-text">
        <Spinner />
        <span>Loading workspace...</span>
      </div>
    )
  }

  if (!activeOrganization) {
    return (
      <div>
        <PageHeader
          title="Overview"
          description="Set up your organization workspace to begin managing security evidence."
        />
        <EmptyState
          icon={Building2}
          title="Create your first organization"
          description="ProofDesk isolates documents, questionnaires, and audit events inside organization workspaces. Create an organization to get started."
          action={
            <Link to="/organizations" className={buttonVariants()}>
              <Plus className="h-4 w-4" />
              <span>Create organization</span>
            </Link>
          }
        />
      </div>
    )
  }

  const loading = dataState.orgId !== activeOrgId
  const evidence = loading ? [] : dataState.evidence
  const questionnaires = loading ? [] : dataState.questionnaires
  const securityQuestions = loading ? [] : dataState.securityQuestions
  const auditLogs = loading ? [] : dataState.auditLogs
  const error = loading ? null : dataState.error
  const proofGapAnalysis = analyzeProofGaps(securityQuestions)

  const totalQuestions = questionnaires.reduce(
    (sum, q) => sum + q.question_count,
    0,
  )
  const approvedQuestions = questionnaires.reduce(
    (sum, q) => sum + q.approved_count,
    0,
  )
  const missingEvidenceQuestions = questionnaires.reduce(
    (sum, q) => sum + q.missing_evidence_count,
    0,
  )

  const filteredQuestionnaires = questionnaires.filter((q) => {
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter
    const needle = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !needle ||
      q.title.toLowerCase().includes(needle) ||
      (q.customer_name?.toLowerCase().includes(needle) ?? false)
    return matchesStatus && matchesSearch
  })

  const fullName = (user?.user_metadata?.full_name as string | undefined) || ''
  const welcomeTitle = fullName ? `Welcome back, ${fullName}` : 'Overview'

  const hasEvidence = evidence.length > 0
  const hasQuestionnaire = questionnaires.length > 0
  const showChecklist = !loading && (!hasEvidence || !hasQuestionnaire)

  return (
    <div className="min-w-0">
      <div className="relative">
        <BrandWatermark variant="dashboard" />
        <div className="relative z-10">
          <PageHeader
            title={welcomeTitle}
        description={`Security questionnaire workspace for ${activeOrganization.name}.`}
        actions={
          <>
            <Link
              to="/evidence"
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Upload evidence
            </Link>
            <Link to="/questionnaires" className={buttonVariants({ size: 'sm' })}>
              <Plus className="h-3.5 w-3.5" />
              <span>New questionnaire</span>
            </Link>
          </>
        }
      />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <Link
          to="/questionnaires"
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          <span>Import spreadsheet</span>
        </Link>
        <Link
          to="/evidence"
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Document library</span>
        </Link>
        <Link
          to="/settings"
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          <CreditCard className="h-3.5 w-3.5" />
          <span>Plans &amp; billing</span>
        </Link>
        <Link
          to="/help"
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Help &amp; FAQ</span>
        </Link>
      </div>

      {/* Guided Onboarding Checklist */}
      {showChecklist && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle>Getting started checklist</CardTitle>
            <CardDescription>
              Complete these three steps to activate evidence-backed security reviews.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            <div className="inset flex items-start gap-2.5 !p-4">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-neu-heading">
                  1. Workspace created
                </p>
                <p className="text-[11px] text-neu-text">
                  {activeOrganization.name} is isolated with RLS.
                </p>
              </div>
            </div>

            <Link
              to="/evidence"
              className="inset flex items-start gap-2.5 !p-4 transition-opacity hover:opacity-85"
            >
              {hasEvidence ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-neu-text/50" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-neu-heading">
                  2. Upload security evidence
                </p>
                <p className="text-[11px] text-neu-text">
                  {hasEvidence
                    ? `${evidence.length} document(s) stored privately.`
                    : 'Add policies, SOC/ISO docs, or architecture PDFs.'}
                </p>
              </div>
            </Link>

            <Link
              to="/questionnaires"
              className="inset flex items-start gap-2.5 !p-4 transition-opacity hover:opacity-85"
            >
              {hasQuestionnaire ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-neu-text/50" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-neu-heading">
                  3. Import or try sample
                </p>
                <p className="text-[11px] text-neu-text">
                  {hasQuestionnaire
                    ? `${questionnaires.length} questionnaire(s) active.`
                    : 'Load the 12-question sample or upload .xlsx.'}
                </p>
              </div>
            </Link>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      {/* Summary metrics: 1 col mobile -> 2 cols laptop -> 4 cols wide PC */}
      <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-neu-text">
                Evidence documents
              </p>
              <p className="mt-1 text-2xl font-semibold text-neu-heading">
                {loading ? '—' : evidence.length}
              </p>
            </div>
            <div className="chip shrink-0">
              <FileText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-neu-text">
                Questionnaires
              </p>
              <p className="mt-1 text-2xl font-semibold text-neu-heading">
                {loading ? '—' : questionnaires.length}
              </p>
            </div>
            <div className="chip chip--pink shrink-0">
              <ClipboardCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-neu-text">
                Approved answers
              </p>
              <p className="mt-1 text-2xl font-semibold text-neu-heading">
                {loading ? '—' : `${approvedQuestions}/${totalQuestions}`}
              </p>
            </div>
            <div className="chip shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-neu-text">
                Missing evidence
              </p>
              <p className="mt-1 text-2xl font-semibold text-neu-heading">
                {loading ? '—' : missingEvidenceQuestions}
              </p>
            </div>
            <div className="chip chip--pink shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ProofGap Readiness Engine */}
      <ProofGapCard
        organizationName={activeOrganization.name}
        evidenceCount={evidence.length}
        questionnaireCount={questionnaires.length}
        analysis={proofGapAnalysis}
        loading={loading}
      />

      {/* Responsive Split: 1 col mobile/laptop -> 3 cols wide PC */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent questionnaires */}
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Recent questionnaires</CardTitle>
              <CardDescription>
                Track review progress and missing-evidence gaps.
              </CardDescription>
            </div>
            <Link
              to="/questionnaires"
              className="text-xs font-semibold text-neu-accent hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-neu-text">
                <Spinner />
                <span>Loading questionnaires...</span>
              </div>
            ) : questionnaires.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No questionnaires yet"
                description="Create a questionnaire manually or import questions from an .xlsx / .csv sheet."
                action={
                  <Link
                    to="/questionnaires"
                    className={buttonVariants({ size: 'sm' })}
                  >
                    Create questionnaire
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 text-neu-text" />
                    <Input
                      type="search"
                      placeholder="Search questionnaires..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter questionnaires by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="neu-input h-10 px-3 text-xs font-medium text-neu-heading"
                  >
                    <option value="all">All statuses</option>
                    <option value="draft">Draft</option>
                    <option value="in_progress">In progress</option>
                    <option value="in_review">In review</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                {filteredQuestionnaires.length === 0 ? (
                  <p className="py-4 text-center text-xs text-neu-text">
                    No questionnaires match your search filter.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredQuestionnaires.slice(0, 6).map((q) => (
                      <div
                        key={q.id}
                        className="inset flex flex-col gap-2.5 !p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/questionnaires/${q.id}`}
                            className="block truncate text-sm font-semibold text-neu-heading hover:text-neu-accent"
                          >
                            {q.title}
                          </Link>
                          <p className="mt-0.5 truncate text-xs text-neu-text">
                            {q.customer_name ? `${q.customer_name} · ` : ''}
                            {q.approved_count}/{q.question_count} approved
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {q.missing_evidence_count > 0 && (
                            <Badge tone="warning">
                              {q.missing_evidence_count} missing proof
                            </Badge>
                          )}
                          <Badge tone="neutral">
                            {q.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent audit trail */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="chip !h-8 !w-8 !rounded-xl">
                <Activity className="h-4 w-4" />
              </span>
              <CardTitle>Audit trail</CardTitle>
            </div>
            <CardDescription>
              Non-sensitive organization events.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-neu-text">
                <Spinner />
                <span>Loading events...</span>
              </div>
            ) : auditLogs.length === 0 ? (
              <p className="text-xs text-neu-text">
                No audit events recorded yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {auditLogs.map((log) => (
                  <li key={log.id} className="inset !p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-neu-heading">
                        {log.action}
                      </span>
                      <span className="shrink-0 text-[11px] text-neu-text">
                        {formatDate(log.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-neu-text">
                      {log.entity_type}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
