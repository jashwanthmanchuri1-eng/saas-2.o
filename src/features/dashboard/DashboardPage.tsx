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
import { formatDate } from '../../lib/utils'
import { listAuditLogs } from '../../services/auditService'
import { listEvidenceDocuments } from '../../services/evidenceService'
import {
  listOrganizationSecurityQuestions,
  listQuestionnaires,
  type OrganizationSecurityQuestion,
} from '../../services/questionnaireService'
import { analyzeProofGaps } from '../../lib/proofGap'
import { ProofGapCard } from './ProofGapCard'
import type {
  AuditLogEntry,
  EvidenceDocument,
  QuestionnaireSummary,
} from '../../types/domain'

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
      <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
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
    <div>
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

      {/* Quick Actions */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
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
          <span>Plans & purchases</span>
        </Link>
        <Link
          to="/help"
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Help & FAQ</span>
        </Link>
      </div>

      {/* Guided Onboarding Checklist */}
      {showChecklist && (
        <Card className="mb-6 border-sky-200/80 bg-sky-50/40 dark:border-sky-900/50 dark:bg-sky-950/20">
          <CardHeader className="pb-3">
            <CardTitle>Getting started checklist</CardTitle>
            <CardDescription>
              Complete these three steps to activate evidence-backed security reviews.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-navy-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  1. Workspace created
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeOrganization.name} is isolated with RLS.
                </p>
              </div>
            </div>

            <Link
              to="/evidence"
              className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-navy-900 dark:hover:border-slate-700"
            >
              {hasEvidence ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
              )}
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  2. Upload security evidence
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {hasEvidence
                    ? `${evidence.length} document(s) stored privately.`
                    : 'Add policies, SOC/ISO docs, or architecture PDFs.'}
                </p>
              </div>
            </Link>

            <Link
              to="/questionnaires"
              className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-navy-900 dark:hover:border-slate-700"
            >
              {hasQuestionnaire ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
              )}
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  3. Import or try sample
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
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

      {/* Summary metrics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Evidence documents
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {loading ? '—' : evidence.length}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <FileText className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Questionnaires
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {loading ? '—' : questionnaires.length}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <ClipboardCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Approved answers
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {loading ? '—' : `${approvedQuestions}/${totalQuestions}`}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Missing evidence
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {loading ? '—' : missingEvidenceQuestions}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Unique ProofGap Readiness Engine */}
      <ProofGapCard
        organizationName={activeOrganization.name}
        evidenceCount={evidence.length}
        questionnaireCount={questionnaires.length}
        analysis={proofGapAnalysis}
        loading={loading}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent questionnaires */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Recent questionnaires</CardTitle>
              <CardDescription>
                Track review progress and missing-evidence gaps.
              </CardDescription>
            </div>
            <Link
              to="/questionnaires"
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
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
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="search"
                      placeholder="Search questionnaires..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter questionnaires by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200"
                  >
                    <option value="all">All statuses</option>
                    <option value="draft">Draft</option>
                    <option value="in_progress">In progress</option>
                    <option value="in_review">In review</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                {filteredQuestionnaires.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No questionnaires match your search filter.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredQuestionnaires.slice(0, 6).map((q) => (
                      <li
                        key={q.id}
                        className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/questionnaires/${q.id}`}
                            className="truncate text-sm font-medium text-slate-900 hover:underline dark:text-slate-100"
                          >
                            {q.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {q.customer_name ? `${q.customer_name} · ` : ''}
                            {q.approved_count}/{q.question_count} approved
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {q.missing_evidence_count > 0 && (
                            <Badge tone="warning">
                              {q.missing_evidence_count} missing proof
                            </Badge>
                          )}
                          <Badge tone="neutral">
                            {q.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent audit trail */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-slate-500" />
              <CardTitle>Audit trail</CardTitle>
            </div>
            <CardDescription>
              Non-sensitive organization events.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
                <Spinner />
                <span>Loading events...</span>
              </div>
            ) : auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">
                No audit events recorded yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {auditLogs.map((log) => (
                  <li key={log.id} className="text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800">
                        {log.action}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(log.created_at)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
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
