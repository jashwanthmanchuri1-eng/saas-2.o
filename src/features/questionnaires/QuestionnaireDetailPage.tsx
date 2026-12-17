import { ArrowLeft, CheckCircle2, FileText, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/shared/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { Badge, type BadgeTone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { Label } from '../../components/ui/Label'
import { Spinner } from '../../components/ui/Spinner'
import { Textarea } from '../../components/ui/Textarea'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { cn, formatDate } from '../../lib/utils'
import { listEvidenceDocuments } from '../../services/evidenceService'
import {
  getQuestionnaireDetail,
  getServerAiDraftStatus,
  saveQuestionAnswer,
} from '../../services/questionnaireService'
import type {
  AnswerApprovalStatus,
  EvidenceDocument,
  Questionnaire,
  QuestionWithAnswer,
} from '../../types/domain'

const APPROVAL_BADGE: Record<
  AnswerApprovalStatus,
  { label: string; tone: BadgeTone }
> = {
  missing_evidence: { label: 'Missing evidence', tone: 'warning' },
  draft: { label: 'Draft', tone: 'neutral' },
  needs_review: { label: 'Needs review', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
}

export function QuestionnaireDetailPage() {
  const { questionnaireId } = useParams<{ questionnaireId: string }>()
  const { user } = useAuth()
  const { activeOrganization } = useOrganization()

  const [detailState, setDetailState] = useState<{
    key: string
    questionnaire: Questionnaire | null
    items: QuestionWithAnswer[]
    evidenceDocs: EvidenceDocument[]
    error: string | null
  }>({
    key: '',
    questionnaire: null,
    items: [],
    evidenceDocs: [],
    error: null,
  })
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    null,
  )
  const [answerText, setAnswerText] = useState('')
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)

  const activeOrgId = activeOrganization?.id ?? ''
  const requestKey =
    activeOrgId && questionnaireId ? `${activeOrgId}:${questionnaireId}` : ''

  useEffect(() => {
    if (!activeOrgId || !questionnaireId) return

    let cancelled = false
    Promise.all([
      getQuestionnaireDetail(activeOrgId, questionnaireId),
      listEvidenceDocuments(activeOrgId),
    ])
      .then(([detail, docs]) => {
        if (cancelled) return
        setDetailState({
          key: `${activeOrgId}:${questionnaireId}`,
          questionnaire: detail.questionnaire,
          items: detail.items,
          evidenceDocs: docs,
          error: null,
        })
        const firstItem = detail.items[0] ?? null
        setSelectedQuestionId(firstItem?.question.id ?? null)
        setAnswerText(firstItem?.answer?.answer_text ?? '')
        setSelectedDocIds(firstItem?.answer?.evidence_document_ids ?? [])
      })
      .catch((err) => {
        if (cancelled) return
        setDetailState({
          key: `${activeOrgId}:${questionnaireId}`,
          questionnaire: null,
          items: [],
          evidenceDocs: [],
          error:
            err instanceof Error
              ? err.message
              : 'Failed to load questionnaire.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [activeOrgId, questionnaireId])

  const loading = Boolean(requestKey && detailState.key !== requestKey)
  const questionnaire =
    detailState.key === requestKey ? detailState.questionnaire : null
  const items = useMemo(
    () => (detailState.key === requestKey ? detailState.items : []),
    [detailState.key, detailState.items, requestKey],
  )
  const evidenceDocs =
    detailState.key === requestKey ? detailState.evidenceDocs : []
  const error = detailState.key === requestKey ? detailState.error : null

  const selectedItem = useMemo(
    () => items.find((i) => i.question.id === selectedQuestionId) ?? null,
    [items, selectedQuestionId],
  )

  const selectQuestion = (item: QuestionWithAnswer) => {
    setSelectedQuestionId(item.question.id)
    setAnswerText(item.answer?.answer_text ?? '')
    setSelectedDocIds(item.answer?.evidence_document_ids ?? [])
    setSaveError(null)
    setSaveMessage(null)
    setAiNotice(null)
  }

  const toggleEvidenceDoc = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((id) => id !== docId)
        : [...prev, docId],
    )
  }

  const handleSave = async (targetStatus: AnswerApprovalStatus) => {
    if (!activeOrganization || !user || !selectedItem) return
    setSaving(true)
    setSaveError(null)
    setSaveMessage(null)

    try {
      const excerpts = evidenceDocs
        .filter((d) => selectedDocIds.includes(d.id))
        .map((d) => ({
          document_id: d.id,
          document_title: d.title,
          excerpt: `Referenced document: ${d.file_name}`,
        }))

      const updatedAnswer = await saveQuestionAnswer({
        organizationId: activeOrganization.id,
        questionId: selectedItem.question.id,
        userId: user.id,
        answerText,
        approvalStatus: targetStatus,
        evidenceDocumentIds: selectedDocIds,
        evidenceExcerpts: excerpts,
      })

      setDetailState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.question.id === selectedItem.question.id
            ? { ...item, answer: updatedAnswer }
            : item,
        ),
      }))

      setSaveMessage(
        targetStatus === 'approved'
          ? 'Answer approved with linked evidence.'
          : 'Answer saved.',
      )
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save answer.',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleRequestAiDraft = () => {
    const status = getServerAiDraftStatus()
    setAiNotice(status.message)
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
        <Spinner />
        <span>Loading questionnaire...</span>
      </div>
    )
  }

  if (error || !questionnaire) {
    return (
      <div className="space-y-4">
        <Link
          to="/questionnaires"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to questionnaires</span>
        </Link>
        <Alert tone="error">{error ?? 'Questionnaire not found.'}</Alert>
      </div>
    )
  }

  const currentStatus: AnswerApprovalStatus =
    selectedItem?.answer?.approval_status ?? 'missing_evidence'

  return (
    <div>
      <div className="mb-4">
        <Link
          to="/questionnaires"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All questionnaires</span>
        </Link>
      </div>

      <PageHeader
        title={questionnaire.title}
        description={`${questionnaire.customer_name ? `${questionnaire.customer_name} · ` : ''}${items.length} questions · Created ${formatDate(questionnaire.created_at)}`}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Question List */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Questions ({items.length})</CardTitle>
            <CardDescription>
              Unsupported questions remain flagged as missing evidence.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[70vh] overflow-y-auto p-2">
            <ul className="space-y-1">
              {items.map((item) => {
                const { question, answer } = item
                const status: AnswerApprovalStatus =
                  answer?.approval_status ?? 'missing_evidence'
                const meta = APPROVAL_BADGE[status]
                const isSelected = question.id === selectedQuestionId

                return (
                  <li key={question.id}>
                    <button
                      type="button"
                      onClick={() => selectQuestion(item)}
                      className={cn(
                        'w-full rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer',
                        isSelected
                          ? 'border-slate-300 bg-slate-50'
                          : 'border-transparent hover:bg-slate-50/70',
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-400">
                          Q{question.question_index}
                          {question.section_name
                            ? ` · ${question.section_name}`
                            : ''}
                        </span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      <p className="line-clamp-2 text-xs font-medium text-slate-800">
                        {question.question_text}
                      </p>
                    </button>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>

        {/* Answer Editor */}
        <Card className="lg:col-span-7">
          {selectedItem ? (
            <>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    Question {selectedItem.question.question_index}
                  </span>
                  <Badge tone={APPROVAL_BADGE[currentStatus].tone}>
                    {APPROVAL_BADGE[currentStatus].label}
                  </Badge>
                </div>
                <CardTitle className="mt-2 text-base leading-snug">
                  {selectedItem.question.question_text}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-5">
                {saveError && <Alert tone="error">{saveError}</Alert>}
                {saveMessage && <Alert tone="success">{saveMessage}</Alert>}
                {aiNotice && (
                  <Alert tone="info" title="Server-side AI architecture">
                    {aiNotice}
                  </Alert>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <Label htmlFor="answer-editor">Response</Label>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleRequestAiDraft}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Draft from evidence (Server AI)</span>
                    </Button>
                  </div>
                  <Textarea
                    id="answer-editor"
                    rows={6}
                    placeholder="Write an accurate response grounded in your organization's uploaded evidence..."
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                  />
                </div>

                {/* Supporting Evidence Selector */}
                <div>
                  <Label>Supporting evidence documents</Label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Select one or more documents from your Evidence Library. Approval requires at least one linked evidence document.
                  </p>

                  {evidenceDocs.length === 0 ? (
                    <div className="mt-2 rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                      No evidence documents uploaded yet.{' '}
                      <Link
                        to="/evidence"
                        className="font-medium text-slate-900 underline"
                      >
                        Upload evidence
                      </Link>
                      .
                    </div>
                  ) : (
                    <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
                      {evidenceDocs.map((doc) => {
                        const checked = selectedDocIds.includes(doc.id)
                        return (
                          <label
                            key={doc.id}
                            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEvidenceDoc(doc.id)}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-navy-900"
                            />
                            <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate font-medium text-slate-800">
                              {doc.title}
                            </span>
                            <span className="ml-auto text-[11px] text-slate-400">
                              {doc.file_name}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={saving}
                      onClick={() => handleSave('draft')}
                    >
                      Save draft
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={saving}
                      onClick={() => handleSave('needs_review')}
                    >
                      Mark needs review
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={saving}
                      onClick={() => handleSave('missing_evidence')}
                    >
                      Mark missing evidence
                    </Button>
                  </div>

                  <Button
                    size="sm"
                    loading={saving}
                    onClick={() => handleSave('approved')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve answer</span>
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="py-12 text-center text-xs text-slate-500">
              Select a question to view and edit its response.
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}
