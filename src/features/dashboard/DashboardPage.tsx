import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Plus,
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
import { Spinner } from '../../components/ui/Spinner'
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
  const { activeOrganization, loading: orgLoading } = useOrganization()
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

  return (
    <div>
      <PageHeader
        title="Overview"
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
              <p className="text-xs font-medium text-slate-500">
                Evidence documents
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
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
              <p className="text-xs font-medium text-slate-500">
                Questionnaires
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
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
              <p className="text-xs font-medium text-slate-500">
                Approved answers
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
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
              <p className="text-xs font-medium text-slate-500">
                Missing evidence
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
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
              <ul className="divide-y divide-slate-100">
                {questionnaires.slice(0, 5).map((q) => (
                  <li
                    key={q.id}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/questionnaires/${q.id}`}
                        className="truncate text-sm font-medium text-slate-900 hover:underline"
                      >
                        {q.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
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
                      <Badge tone="neutral">{q.status.replace('_', ' ')}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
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
