import {
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  ListPlus,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Alert } from '../../components/ui/Alert'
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
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { Spinner } from '../../components/ui/Spinner'
import { Textarea } from '../../components/ui/Textarea'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { cn, formatDate } from '../../lib/utils'
import {
  SAMPLE_CUSTOMER_NAME,
  SAMPLE_QUESTIONNAIRE_TITLE,
  SAMPLE_SECURITY_QUESTIONS,
} from '../../lib/sampleQuestionnaire'
import {
  createQuestionnaire,
  deleteQuestionnaire,
  listQuestionnaires,
  type ParsedQuestionInput,
} from '../../services/questionnaireService'
import type { QuestionnaireSummary } from '../../types/domain'
import { SpreadsheetImporter } from './SpreadsheetImporter'

type CreationMode = 'manual' | 'import'

export function QuestionnairesPage() {
  const { user } = useAuth()
  const { activeOrganization } = useOrganization()
  const navigate = useNavigate()

  const [listState, setListState] = useState<{
    orgId: string
    items: QuestionnaireSummary[]
    error: string | null
  }>({
    orgId: '',
    items: [],
    error: null,
  })
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [mode, setMode] = useState<CreationMode>('manual')
  const [title, setTitle] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [manualQuestionsText, setManualQuestionsText] = useState('')
  const [importedQuestions, setImportedQuestions] = useState<
    ParsedQuestionInput[]
  >([])
  const [sourceFileName, setSourceFileName] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [loadingSample, setLoadingSample] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const activeOrgId = activeOrganization?.id ?? ''

  useEffect(() => {
    if (!activeOrgId) return

    let cancelled = false
    listQuestionnaires(activeOrgId)
      .then((data) => {
        if (!cancelled) {
          setListState({ orgId: activeOrgId, items: data, error: null })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setListState({
            orgId: activeOrgId,
            items: [],
            error:
              err instanceof Error
                ? err.message
                : 'Unable to load questionnaires.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrgId])

  const loading = Boolean(activeOrgId && listState.orgId !== activeOrgId)
  const questionnaires = listState.orgId === activeOrgId ? listState.items : []
  const error =
    actionError ?? (listState.orgId === activeOrgId ? listState.error : null)

  const manualStats = useMemo(() => {
    const rawLines = manualQuestionsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
    const valid = rawLines.filter((line) => line.length >= 3)
    const invalidCount = rawLines.length - valid.length
    return {
      questions: valid.map((questionText) => ({
        sectionName: null,
        questionText,
      })),
      invalidCount,
    }
  }, [manualQuestionsText])

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeOrganization || !user) return

    setFormError(null)
    if (!title.trim()) {
      setFormError('Enter a questionnaire title.')
      return
    }

    const questionsToSave =
      mode === 'import' ? importedQuestions : manualStats.questions

    if (mode === 'manual' && manualStats.invalidCount > 0 && questionsToSave.length === 0) {
      setFormError('Each question must be at least 3 characters long.')
      return
    }

    if (questionsToSave.length === 0) {
      setFormError(
        mode === 'import'
          ? 'Upload a spreadsheet and map a valid Question column.'
          : 'Enter at least one question (one per line).',
      )
      return
    }

    setCreating(true)
    try {
      const created = await createQuestionnaire({
        organizationId: activeOrganization.id,
        userId: user.id,
        title: title.trim(),
        customerName: customerName.trim(),
        dueDate: dueDate || undefined,
        sourceFileName: mode === 'import' ? sourceFileName : null,
        questions: questionsToSave,
      })
      navigate(`/questionnaires/${created.id}`)
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to create questionnaire.',
      )
    } finally {
      setCreating(false)
    }
  }

  const handleLoadSample = async () => {
    if (!activeOrganization || !user) return
    setActionError(null)
    setLoadingSample(true)
    try {
      const created = await createQuestionnaire({
        organizationId: activeOrganization.id,
        userId: user.id,
        title: SAMPLE_QUESTIONNAIRE_TITLE,
        customerName: SAMPLE_CUSTOMER_NAME,
        sourceFileName: null,
        questions: SAMPLE_SECURITY_QUESTIONS,
      })
      navigate(`/questionnaires/${created.id}`)
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to load sample questionnaire.',
      )
    } finally {
      setLoadingSample(false)
    }
  }

  const handleDelete = async (questionnaireId: string) => {
    if (!activeOrganization || !user) return
    setActionError(null)
    setDeletingId(questionnaireId)
    try {
      await deleteQuestionnaire(activeOrganization.id, questionnaireId, user.id)
      setListState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== questionnaireId),
      }))
      setConfirmDeleteId(null)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete questionnaire.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  if (!activeOrganization) {
    return (
      <div>
        <PageHeader title="Questionnaires" />
        <EmptyState
          icon={Building2}
          title="Select or create an organization"
          description="Questionnaires belong to an organization workspace."
          action={
            <Link to="/organizations" className={buttonVariants()}>
              Go to Organizations
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Questionnaires"
        description={`Create manually or import .xlsx, .xls, and .csv questionnaires for ${activeOrganization.name}.`}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={loadingSample}
            onClick={handleLoadSample}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Try sample (12 questions)</span>
          </Button>
        }
      />

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Questionnaire */}
        <Card className="h-fit lg:col-span-5">
          <CardHeader>
            <CardTitle>New questionnaire</CardTitle>
            <CardDescription>
              Author questions manually or map columns from a spreadsheet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mode Switcher */}
            <div className="mb-4 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('manual')
                  setFormError(null)
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  mode === 'manual'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900',
                )}
              >
                <ListPlus className="h-3.5 w-3.5" />
                <span>Manual</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('import')
                  setFormError(null)
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  mode === 'import'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900',
                )}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Import Excel / CSV</span>
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              {formError && <Alert tone="error">{formError}</Alert>}

              <div>
                <Label htmlFor="q-title">Questionnaire title *</Label>
                <Input
                  id="q-title"
                  placeholder="Enterprise Vendor Security Review"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="q-customer">Customer / company</Label>
                  <Input
                    id="q-customer"
                    placeholder="Globex Corp"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="q-due">Due date</Label>
                  <Input
                    id="q-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>

              {mode === 'import' ? (
                <SpreadsheetImporter
                  onQuestionsChange={(questions, fileName) => {
                    setImportedQuestions(questions)
                    setSourceFileName(fileName)
                  }}
                  onSuggestedTitle={(suggested) => {
                    if (!title.trim()) {
                      setTitle(suggested)
                    }
                  }}
                />
              ) : (
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="q-lines">Questions (one per line) *</Label>
                    <span className="text-[11px] text-slate-500">
                      {manualStats.questions.length} valid
                      {manualStats.invalidCount > 0
                        ? ` · ${manualStats.invalidCount} too short`
                        : ''}
                    </span>
                  </div>
                  <Textarea
                    id="q-lines"
                    rows={6}
                    placeholder={
                      'Is customer data encrypted at rest using AES-256?\nDo you enforce MFA for all production infrastructure access?'
                    }
                    value={manualQuestionsText}
                    onChange={(e) => setManualQuestionsText(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              )}

              <Button type="submit" loading={creating} className="w-full">
                <Plus className="h-4 w-4" />
                <span>
                  {mode === 'import' && importedQuestions.length > 0
                    ? `Save questionnaire (${importedQuestions.length} questions)`
                    : 'Create questionnaire'}
                </span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Questionnaire List */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Active questionnaires ({questionnaires.length})</CardTitle>
            <CardDescription>
              Open any questionnaire to manage questions, link organization evidence, approve answers, and export to Excel.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
                <Spinner />
                <span>Loading questionnaires...</span>
              </div>
            ) : questionnaires.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No questionnaires yet"
                description="Create your first security questionnaire manually or import an Excel/CSV file on the left."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {questionnaires.map((q) => {
                  const pct =
                    q.question_count > 0
                      ? Math.round((q.approved_count / q.question_count) * 100)
                      : 0
                  const isConfirming = confirmDeleteId === q.id

                  return (
                    <li
                      key={q.id}
                      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/questionnaires/${q.id}`}
                            className="text-sm font-semibold text-slate-900 hover:underline"
                          >
                            {q.title}
                          </Link>
                          <Badge tone="neutral">
                            {q.status.replace('_', ' ')}
                          </Badge>
                          {q.missing_evidence_count > 0 && (
                            <Badge tone="warning">
                              {q.missing_evidence_count} NEEDS_EVIDENCE
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {q.customer_name ? `${q.customer_name} · ` : ''}
                          {q.approved_count}/{q.question_count} approved ({pct}%)
                          {q.due_date ? ` · Due ${formatDate(q.due_date)}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/questionnaires/${q.id}`}
                          className={buttonVariants({
                            variant: 'secondary',
                            size: 'sm',
                          })}
                        >
                          Open workspace
                        </Link>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="danger"
                              size="sm"
                              loading={deletingId === q.id}
                              onClick={() => handleDelete(q.id)}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(q.id)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Delete ${q.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
