import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState } from '../../components/shared/EmptyState'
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
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { Spinner } from '../../components/ui/Spinner'
import { Textarea } from '../../components/ui/Textarea'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { cn, formatDate } from '../../lib/utils'
import {
  getEvidenceSignedUrl,
  listEvidenceDocuments,
} from '../../services/evidenceService'
import {
  findMatchingApprovedAnswers,
  type ApprovedLibraryEntry,
} from '../../lib/answerLibrary'
import {
  addQuestionToQuestionnaire,
  deleteQuestionnaireQuestion,
  exportQuestionnaireToExcel,
  generateServerAiDraft,
  getQuestionnaireDetail,
  listApprovedAnswerLibrary,
  saveQuestionAnswer,
  updateQuestionnaireQuestion,
  updateQuestionnaireStatus,
} from '../../services/questionnaireService'
import type {
  AnswerApprovalStatus,
  EvidenceDocument,
  Questionnaire,
  QuestionnaireStatus,
  QuestionWithAnswer,
} from '../../types/domain'

const APPROVAL_BADGE: Record<
  AnswerApprovalStatus,
  { label: string; tone: BadgeTone }
> = {
  missing_evidence: { label: 'NEEDS_EVIDENCE', tone: 'warning' },
  draft: { label: 'Draft', tone: 'neutral' },
  needs_review: { label: 'Pending review', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
}

type StatusFilter = 'all' | AnswerApprovalStatus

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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [questionSearch, setQuestionSearch] = useState('')
  const [evidenceSearch, setEvidenceSearch] = useState('')

  // Add Question inline state
  const [showAddQuestion, setShowAddQuestion] = useState(false)
  const [newQuestionText, setNewQuestionText] = useState('')
  const [newSectionName, setNewSectionName] = useState('')
  const [addingQuestion, setAddingQuestion] = useState(false)
  const [questionActionError, setQuestionActionError] = useState<string | null>(
    null,
  )

  // Edit / Delete selected question state
  const [isEditingQuestion, setIsEditingQuestion] = useState(false)
  const [editQuestionText, setEditQuestionText] = useState('')
  const [editSectionName, setEditSectionName] = useState('')
  const [savingQuestionEdit, setSavingQuestionEdit] = useState(false)
  const [confirmDeleteQuestion, setConfirmDeleteQuestion] = useState(false)
  const [deletingQuestion, setDeletingQuestion] = useState(false)

  // Answer editor state
  const [answerText, setAnswerText] = useState('')
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([])
  const [savingAnswer, setSavingAnswer] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)
  const [aiConfidence, setAiConfidence] = useState<{
    score: number
    label: 'high' | 'medium' | 'low'
    reason: string
  } | null>(null)
  const [generatingAiDraft, setGeneratingAiDraft] = useState(false)
  const [answerLibrary, setAnswerLibrary] = useState<ApprovedLibraryEntry[]>([])

  // Header status & export state
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [headerNotice, setHeaderNotice] = useState<string | null>(null)

  const activeOrgId = activeOrganization?.id ?? ''
  const requestKey =
    activeOrgId && questionnaireId ? `${activeOrgId}:${questionnaireId}` : ''

  useEffect(() => {
    if (!activeOrgId || !questionnaireId) return

    let cancelled = false
    Promise.all([
      getQuestionnaireDetail(activeOrgId, questionnaireId),
      listEvidenceDocuments(activeOrgId),
      listApprovedAnswerLibrary(activeOrgId).catch(() => []),
    ])
      .then(([detail, docs, library]) => {
        if (cancelled) return
        setDetailState({
          key: `${activeOrgId}:${questionnaireId}`,
          questionnaire: detail.questionnaire,
          items: detail.items,
          evidenceDocs: docs,
          error: null,
        })
        setAnswerLibrary(library)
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
  const evidenceDocs = useMemo(
    () => (detailState.key === requestKey ? detailState.evidenceDocs : []),
    [detailState.key, detailState.evidenceDocs, requestKey],
  )
  const error = detailState.key === requestKey ? detailState.error : null

  const filteredItems = useMemo(() => {
    const query = questionSearch.trim().toLowerCase()
    return items.filter(({ question, answer }) => {
      const status: AnswerApprovalStatus =
        answer?.approval_status ?? 'missing_evidence'
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false
      }
      if (!query) return true
      return (
        question.question_text.toLowerCase().includes(query) ||
        (question.section_name?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [items, statusFilter, questionSearch])

  const filteredEvidenceDocs = useMemo(() => {
    const query = evidenceSearch.trim().toLowerCase()
    if (!query) return evidenceDocs
    return evidenceDocs.filter(
      (doc) =>
        doc.title.toLowerCase().includes(query) ||
        doc.file_name.toLowerCase().includes(query),
    )
  }, [evidenceDocs, evidenceSearch])

  const selectedItem = useMemo(
    () => items.find((i) => i.question.id === selectedQuestionId) ?? null,
    [items, selectedQuestionId],
  )

  const selectQuestion = (item: QuestionWithAnswer | null) => {
    setSelectedQuestionId(item?.question.id ?? null)
    setAnswerText(item?.answer?.answer_text ?? '')
    setSelectedDocIds(item?.answer?.evidence_document_ids ?? [])
    setSaveError(null)
    setSaveMessage(null)
    setAiNotice(null)
    setAiConfidence(null)
    setIsEditingQuestion(false)
    setConfirmDeleteQuestion(false)
    setQuestionActionError(null)
  }

  const toggleEvidenceDoc = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((id) => id !== docId)
        : [...prev, docId],
    )
  }

  const handleStatusUpdate = async (nextStatus: QuestionnaireStatus) => {
    if (!activeOrganization || !user || !questionnaire) return
    setUpdatingStatus(true)
    setHeaderNotice(null)
    setQuestionActionError(null)
    try {
      const updated = await updateQuestionnaireStatus(
        activeOrganization.id,
        questionnaire.id,
        user.id,
        nextStatus,
      )
      setDetailState((prev) => ({ ...prev, questionnaire: updated }))
      setHeaderNotice(`Questionnaire marked ${nextStatus.replace('_', ' ')}.`)
    } catch (err) {
      setQuestionActionError(
        err instanceof Error ? err.message : 'Unable to update status.',
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleExportExcel = async () => {
    if (!activeOrganization || !user || !questionnaire) return
    setExporting(true)
    setHeaderNotice(null)
    setQuestionActionError(null)
    try {
      const fileName = await exportQuestionnaireToExcel({
        organizationId: activeOrganization.id,
        actorUserId: user.id,
        questionnaire,
        items,
        evidenceDocs,
      })
      setHeaderNotice(`Exported ${fileName}.`)
    } catch (err) {
      setQuestionActionError(
        err instanceof Error ? err.message : 'Excel export failed.',
      )
    } finally {
      setExporting(false)
    }
  }

  const handleExportReport = () => {
    if (!activeOrganization || !questionnaire || items.length === 0) return
    const docMap = new Map(evidenceDocs.map((d) => [d.id, d.title]))
    const counts = items.reduce(
      (acc, { answer }) => {
        const st = answer?.approval_status ?? 'missing_evidence'
        acc[st] += 1
        return acc
      },
      { approved: 0, needs_review: 0, draft: 0, missing_evidence: 0 },
    )
    const lines = [
      `# Security Assessment Report: ${questionnaire.title}`,
      '',
      `- **Organization:** ${activeOrganization.name}`,
      questionnaire.customer_name
        ? `- **Customer:** ${questionnaire.customer_name}`
        : null,
      `- **Status:** ${questionnaire.status.replace('_', ' ')}`,
      `- **Generated:** ${new Date().toISOString().slice(0, 10)}`,
      `- **Summary:** ${counts.approved} Approved · ${counts.needs_review} Pending Review · ${counts.draft} Draft · ${counts.missing_evidence} Needs Evidence (${items.length} total)`,
      '',
      '---',
      '',
      ...items.flatMap(({ question, answer }, index) => {
        const st = answer?.approval_status ?? 'missing_evidence'
        const statusLabel = APPROVAL_BADGE[st].label
        const citedTitles = (answer?.evidence_document_ids ?? [])
          .map((id) => docMap.get(id))
          .filter((t): t is string => Boolean(t))
        return [
          `### ${index + 1}. ${question.question_text}`,
          question.section_name ? `*Section: ${question.section_name}*` : '',
          `- **Review Status:** ${statusLabel}`,
          `- **Evidence Grounding:** ${citedTitles.length > 0 ? citedTitles.join(', ') : 'None linked'}`,
          '',
          answer?.answer_text?.trim()
            ? answer.answer_text.trim()
            : '_No response recorded yet._',
          '',
        ].filter((line) => line !== null)
      }),
    ].filter((line): line is string => line !== null)

    const blob = new Blob([lines.join('\n')], {
      type: 'text/markdown;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    const slug = questionnaire.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    anchor.href = url
    anchor.download = `${slug || 'security-assessment'}-report.md`
    anchor.click()
    URL.revokeObjectURL(url)
    setHeaderNotice(`Exported ${anchor.download}.`)
  }

  const handleAddQuestion = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeOrganization || !user || !questionnaire) return
    setAddingQuestion(true)
    setQuestionActionError(null)
    try {
      const created = await addQuestionToQuestionnaire({
        organizationId: activeOrganization.id,
        questionnaireId: questionnaire.id,
        userId: user.id,
        questionText: newQuestionText,
        sectionName: newSectionName || null,
      })
      setDetailState((prev) => ({
        ...prev,
        items: [...prev.items, created],
      }))
      setNewQuestionText('')
      setNewSectionName('')
      setShowAddQuestion(false)
      selectQuestion(created)
    } catch (err) {
      setQuestionActionError(
        err instanceof Error ? err.message : 'Failed to add question.',
      )
    } finally {
      setAddingQuestion(false)
    }
  }

  const startEditQuestion = () => {
    if (!selectedItem) return
    setEditQuestionText(selectedItem.question.question_text)
    setEditSectionName(selectedItem.question.section_name ?? '')
    setIsEditingQuestion(true)
    setConfirmDeleteQuestion(false)
    setQuestionActionError(null)
  }

  const handleSaveQuestionEdit = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeOrganization || !user || !selectedItem) return
    setSavingQuestionEdit(true)
    setQuestionActionError(null)
    try {
      const updatedQ = await updateQuestionnaireQuestion({
        organizationId: activeOrganization.id,
        questionId: selectedItem.question.id,
        userId: user.id,
        questionText: editQuestionText,
        sectionName: editSectionName || null,
      })
      setDetailState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.question.id === updatedQ.id
            ? { ...item, question: updatedQ }
            : item,
        ),
      }))
      setIsEditingQuestion(false)
    } catch (err) {
      setQuestionActionError(
        err instanceof Error ? err.message : 'Failed to update question.',
      )
    } finally {
      setSavingQuestionEdit(false)
    }
  }

  const handleDeleteQuestion = async () => {
    if (!activeOrganization || !user || !selectedItem) return
    setDeletingQuestion(true)
    setQuestionActionError(null)
    const targetId = selectedItem.question.id
    try {
      await deleteQuestionnaireQuestion({
        organizationId: activeOrganization.id,
        questionId: targetId,
        userId: user.id,
      })
      const remaining = items.filter((item) => item.question.id !== targetId)
      setDetailState((prev) => ({ ...prev, items: remaining }))
      selectQuestion(remaining[0] ?? null)
    } catch (err) {
      setQuestionActionError(
        err instanceof Error ? err.message : 'Failed to delete question.',
      )
    } finally {
      setDeletingQuestion(false)
    }
  }

  const handleSaveAnswer = async (targetStatus: AnswerApprovalStatus) => {
    if (!activeOrganization || !user || !selectedItem) return
    setSavingAnswer(true)
    setSaveError(null)
    setSaveMessage(null)

    try {
      const availableOrgEvidenceIds = evidenceDocs.map((d) => d.id)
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
        availableOrgEvidenceIds,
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

      if (updatedAnswer.approval_status === 'approved') {
        setSaveMessage('Answer approved with verified organization evidence.')
      } else if (updatedAnswer.approval_status === 'missing_evidence') {
        setSaveMessage('Marked as NEEDS_EVIDENCE.')
      } else if (updatedAnswer.approval_status === 'needs_review') {
        setSaveMessage('Marked as Pending review.')
      } else {
        setSaveMessage('Draft answer saved.')
      }
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save answer.',
      )
    } finally {
      setSavingAnswer(false)
    }
  }

  const handlePreviewEvidence = async (doc: EvidenceDocument) => {
    setSaveError(null)
    try {
      const url = await getEvidenceSignedUrl(doc.storage_path, 60)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to open evidence file.',
      )
    }
  }

  const handleRequestAiDraft = async () => {
    if (!activeOrganization || !selectedItem) return
    setGeneratingAiDraft(true)
    setAiNotice(null)
    setSaveError(null)
    try {
      const result = await generateServerAiDraft({
        organizationId: activeOrganization.id,
        questionText: selectedItem.question.question_text,
        sectionName: selectedItem.question.section_name,
      })
      if (result.status === 'needs_review') {
        setAnswerText(result.draft_answer)
        if (result.cited_document_ids.length > 0) {
          setSelectedDocIds((prev) =>
            Array.from(new Set([...prev, ...result.cited_document_ids])),
          )
        }
        setAiConfidence({
          score: result.confidence_score,
          label: result.confidence_label,
          reason: result.reason,
        })
        setAiNotice(
          `${result.reason} AI output is never auto-approved — review carefully before saving.`,
        )
      } else {
        setAiConfidence({
          score: result.confidence_score,
          label: 'low',
          reason: result.reason,
        })
        setAiNotice(`NEEDS_EVIDENCE: ${result.reason}`)
      }
    } catch (err) {
      setAiNotice(
        err instanceof Error ? err.message : 'Unable to generate Server AI draft.',
      )
    } finally {
      setGeneratingAiDraft(false)
    }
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
  const validDocIdSet = new Set(evidenceDocs.map((d) => d.id))
  const validSelectedDocCount = selectedDocIds.filter((id) =>
    validDocIdSet.has(id),
  ).length

  const statusCounts = items.reduce(
    (acc, { answer }) => {
      const st = answer?.approval_status ?? 'missing_evidence'
      acc[st] += 1
      return acc
    },
    {
      missing_evidence: 0,
      draft: 0,
      needs_review: 0,
      approved: 0,
    },
  )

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
        description={`${questionnaire.customer_name ? `${questionnaire.customer_name} · ` : ''}${items.length} questions · ${statusCounts.approved} approved · Created ${formatDate(questionnaire.created_at)}`}
        actions={
          <>
            <select
              aria-label="Questionnaire status"
              disabled={updatingStatus}
              value={questionnaire.status}
              onChange={(e) =>
                handleStatusUpdate(e.target.value as QuestionnaireStatus)
              }
              className="neu-input h-9 px-3 text-xs font-medium text-neu-heading"
            >
              <option value="draft">Draft</option>
              <option value="in_review">In review</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
            <Button
              variant="secondary"
              size="sm"
              loading={exporting}
              disabled={items.length === 0}
              onClick={handleExportExcel}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={items.length === 0}
              onClick={handleExportReport}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Export Report (.md)</span>
            </Button>
          </>
        }
      />

      {headerNotice && (
        <Alert tone="success" className="mb-4">
          {headerNotice}
        </Alert>
      )}
      {questionActionError && (
        <Alert tone="error" className="mb-4">
          {questionActionError}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Question List */}
        <Card className="lg:col-span-5">
          <CardHeader className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Questions ({items.length})</CardTitle>
                <CardDescription>
                  Unsupported items stay flagged as NEEDS_EVIDENCE.
                </CardDescription>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowAddQuestion((prev) => !prev)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </div>

            {showAddQuestion && (
              <form
                onSubmit={handleAddQuestion}
                className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div>
                  <Label htmlFor="new-q-section">Section (optional)</Label>
                  <Input
                    id="new-q-section"
                    placeholder="Access Control"
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="new-q-text">Question *</Label>
                  <Textarea
                    id="new-q-text"
                    rows={2}
                    placeholder="Describe your MFA policy..."
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    className="mt-1 min-h-16 text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddQuestion(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" loading={addingQuestion}>
                    Save question
                  </Button>
                </div>
              </form>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                type="search"
                placeholder="Filter questions or sections..."
                value={questionSearch}
                onChange={(e) => setQuestionSearch(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', `All (${items.length})`],
                  [
                    'missing_evidence',
                    `NEEDS_EVIDENCE (${statusCounts.missing_evidence})`,
                  ],
                  ['draft', `Draft (${statusCounts.draft})`],
                  ['needs_review', `Pending (${statusCounts.needs_review})`],
                  ['approved', `Approved (${statusCounts.approved})`],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={cn(
                    'rounded-full px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer',
                    statusFilter === value
                      ? 'bg-neu-pink text-neu-heading shadow-[inset_-2px_-2px_5px_var(--neu-light),inset_2px_2px_5px_var(--neu-dark)]'
                      : 'text-neu-text hover:text-neu-heading',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="max-h-[65vh] overflow-y-auto p-2">
            {filteredItems.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={FileText}
                  title="No matching questions"
                  description={
                    items.length === 0
                      ? 'Add your first question above.'
                      : 'Adjust your status filter or search query.'
                  }
                />
              </div>
            ) : (
              <ul className="space-y-1">
                {filteredItems.map((item) => {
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
            )}
          </CardContent>
        </Card>

        {/* Answer & Question Editor */}
        <Card className="lg:col-span-7">
          {selectedItem ? (
            <>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Question {selectedItem.question.question_index}
                    </span>
                    {selectedItem.question.section_name && (
                      <Badge tone="neutral">
                        {selectedItem.question.section_name}
                      </Badge>
                    )}
                    <Badge tone={APPROVAL_BADGE[currentStatus].tone}>
                      {APPROVAL_BADGE[currentStatus].label}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={startEditQuestion}
                      aria-label="Edit question"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    {confirmDeleteQuestion ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="danger"
                          size="sm"
                          loading={deletingQuestion}
                          onClick={handleDeleteQuestion}
                        >
                          Confirm delete
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteQuestion(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteQuestion(true)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label="Delete question"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {isEditingQuestion ? (
                  <form
                    onSubmit={handleSaveQuestionEdit}
                    className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <div>
                      <Label htmlFor="edit-q-section">Section (optional)</Label>
                      <Input
                        id="edit-q-section"
                        value={editSectionName}
                        onChange={(e) => setEditSectionName(e.target.value)}
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-q-text">Question text *</Label>
                      <Textarea
                        id="edit-q-text"
                        rows={3}
                        value={editQuestionText}
                        onChange={(e) => setEditQuestionText(e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsEditingQuestion(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        loading={savingQuestionEdit}
                      >
                        Save question
                      </Button>
                    </div>
                  </form>
                ) : (
                  <CardTitle className="mt-2 text-base leading-snug">
                    {selectedItem.question.question_text}
                  </CardTitle>
                )}
              </CardHeader>

              <CardContent className="space-y-5">
                {saveError && <Alert tone="error">{saveError}</Alert>}
                {saveMessage && <Alert tone="success">{saveMessage}</Alert>}
                {aiNotice && (
                  <Alert tone="info" title="Server-side AI architecture">
                    {aiNotice}
                  </Alert>
                )}

                {(() => {
                  const matches = findMatchingApprovedAnswers(
                    selectedItem.question.question_text,
                    answerLibrary,
                    selectedItem.question.id,
                  )
                  if (matches.length === 0) return null
                  return (
                    <div className="inset !p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-neu-heading">
                        <BookOpenCheck className="h-3.5 w-3.5 text-neu-accent" />
                        <span>Reusable Answer Vault matches ({matches.length})</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-neu-text">
                        Previously approved answers from your organization. Applying copies into the editor for review.
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {matches.map(({ entry, score }) => (
                          <div
                            key={entry.question_id}
                            className="card !rounded-xl !p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="truncate text-[11px] font-medium text-neu-heading">
                                {entry.questionnaire_title}
                              </span>
                              <div className="flex items-center gap-2">
                                <Badge tone="info">{score}% match</Badge>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    setAnswerText(entry.answer_text)
                                    setSaveMessage(
                                      `Loaded approved answer from "${entry.questionnaire_title}". Review and save to approve.`,
                                    )
                                  }}
                                >
                                  Use as draft
                                </Button>
                              </div>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11px] text-neu-text">
                              {entry.answer_text}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })()}

                {/* Answer Confidence & Review Trust Meter */}
                {(() => {
                  const trustScore = aiConfidence
                    ? aiConfidence.score
                    : currentStatus === 'approved' && validSelectedDocCount > 0
                      ? 95
                      : validSelectedDocCount >= 2
                        ? 85
                        : validSelectedDocCount === 1 && answerText.trim()
                          ? 72
                          : answerText.trim()
                            ? 45
                            : 0
                  const trustLabel =
                    trustScore >= 80
                      ? 'High confidence'
                      : trustScore >= 55
                        ? 'Medium confidence'
                        : 'Low / Needs evidence'
                  const trustTone: BadgeTone =
                    trustScore >= 80
                      ? 'success'
                      : trustScore >= 55
                        ? 'info'
                        : 'warning'
                  return (
                    <div className="inset space-y-2 !p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-neu-heading">
                          <ShieldCheck className="h-4 w-4 text-neu-accent" />
                          <span>Answer Confidence &amp; Review Trust</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-neu-heading">
                            {trustScore}%
                          </span>
                          <Badge tone={trustTone}>{trustLabel}</Badge>
                        </div>
                      </div>
                      <div className="progress">
                        <div
                          className="progress__fill"
                          style={{ width: `${trustScore}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-neu-text">
                        {aiConfidence
                          ? aiConfidence.reason
                          : validSelectedDocCount > 0
                            ? `Grounded by ${validSelectedDocCount} linked organization document(s). Human approval required before final export.`
                            : 'Link at least one verified evidence document to raise confidence and unlock approval.'}
                      </p>
                    </div>
                  )
                })()}

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="answer-editor">Response</Label>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={generatingAiDraft}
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Label>
                        Supporting evidence ({validSelectedDocCount} linked)
                      </Label>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Only documents from {activeOrganization?.name} are shown. Never invent unsupported claims.
                      </p>
                    </div>
                    {evidenceDocs.length > 4 && (
                      <div className="relative w-48">
                        <Search className="pointer-events-none absolute left-2 top-2 h-3 w-3 text-slate-400" />
                        <Input
                          type="search"
                          placeholder="Filter evidence..."
                          value={evidenceSearch}
                          onChange={(e) => setEvidenceSearch(e.target.value)}
                          className="h-7 pl-7 text-[11px]"
                        />
                      </div>
                    )}
                  </div>

                  {validSelectedDocCount === 0 && (
                    <Alert tone="warning" className="mt-2">
                      No supporting evidence linked. Unsupported answers cannot be approved and should remain marked <strong>NEEDS_EVIDENCE</strong>.
                    </Alert>
                  )}

                  {evidenceDocs.length === 0 ? (
                    <div className="inset mt-2 !p-3 text-xs text-neu-text">
                      No evidence documents uploaded for this organization yet.{' '}
                      <Link
                        to="/evidence"
                        className="font-semibold text-neu-heading underline"
                      >
                        Upload evidence
                      </Link>
                      .
                    </div>
                  ) : (
                    <div className="inset mt-2 max-h-44 space-y-1.5 overflow-y-auto !p-2.5">
                      {filteredEvidenceDocs.map((doc) => {
                        const checked = selectedDocIds.includes(doc.id)
                        return (
                          <div
                            key={doc.id}
                            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-neu-base/60"
                          >
                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleEvidenceDoc(doc.id)}
                                className="h-3.5 w-3.5 rounded accent-neu-accent"
                              />
                              <FileText className="h-3.5 w-3.5 shrink-0 text-neu-accent" />
                              <span className="truncate font-medium text-neu-heading">
                                {doc.title}
                              </span>
                              <span className="ml-auto hidden truncate text-[11px] text-neu-text sm:inline">
                                {doc.file_name}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => handlePreviewEvidence(doc)}
                              title={`Open ${doc.file_name}`}
                              aria-label={`Open ${doc.file_name}`}
                              className="rounded-lg p-1 text-neu-text hover:text-neu-heading cursor-pointer"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neu-dark/30 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={savingAnswer}
                      onClick={() => handleSaveAnswer('draft')}
                    >
                      Save draft
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={savingAnswer}
                      onClick={() => handleSaveAnswer('needs_review')}
                    >
                      Pending review
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={savingAnswer}
                      onClick={() => handleSaveAnswer('missing_evidence')}
                    >
                      Mark NEEDS_EVIDENCE
                    </Button>
                  </div>

                  <Button
                    size="sm"
                    loading={savingAnswer}
                    onClick={() => handleSaveAnswer('approved')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve answer</span>
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="py-12 text-center text-xs text-slate-500">
              Select a question to view and edit its response, or add a new question on the left.
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}
