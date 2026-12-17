import {
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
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
import { formatDate } from '../../lib/utils'
import {
  createQuestionnaire,
  deleteQuestionnaire,
  listQuestionnaires,
  parseQuestionsFromSpreadsheet,
  type ParsedQuestionInput,
} from '../../services/questionnaireService'
import type { QuestionnaireSummary } from '../../types/domain'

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

  const [title, setTitle] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [manualQuestionsText, setManualQuestionsText] = useState('')
  const [importedQuestions, setImportedQuestions] = useState<
    ParsedQuestionInput[]
  >([])
  const [sourceFileName, setSourceFileName] = useState<string | null>(null)
  const sheetInputRef = useRef<HTMLInputElement>(null)
  const [creating, setCreating] = useState(false)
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

  const clearSpreadsheet = () => {
    setImportedQuestions([])
    setSourceFileName(null)
    if (sheetInputRef.current) {
      sheetInputRef.current.value = ''
    }
  }

  const handleSpreadsheetUpload = async (file: File | null) => {
    setFormError(null)
    if (!file) {
      setImportedQuestions([])
      setSourceFileName(null)
      return
    }
    try {
      const parsed = await parseQuestionsFromSpreadsheet(file)
      setImportedQuestions(parsed)
      setSourceFileName(file.name)
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''))
      }
    } catch (err) {
      setImportedQuestions([])
      setSourceFileName(null)
      setFormError(
        err instanceof Error ? err.message : 'Failed to parse spreadsheet.',
      )
    }
  }

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeOrganization || !user) return

    setFormError(null)
    if (!title.trim()) {
      setFormError('Enter a questionnaire title.')
      return
    }

    const manualLines: ParsedQuestionInput[] = manualQuestionsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length >= 3)
      .map((questionText) => ({ sectionName: null, questionText }))

    const combinedQuestions =
      importedQuestions.length > 0 ? importedQuestions : manualLines

    if (combinedQuestions.length === 0) {
      setFormError(
        'Import an .xlsx / .csv file or enter at least one question (one per line).',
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
        sourceFileName,
        questions: combinedQuestions,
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

  const handleDelete = async (questionnaireId: string) => {
    if (!activeOrganization || !user) return
    setActionError(null)
    try {
      await deleteQuestionnaire(activeOrganization.id, questionnaireId, user.id)
      setListState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== questionnaireId),
      }))
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete questionnaire.',
      )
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
        description={`Import or author customer security questionnaires for ${activeOrganization.name}.`}
      />

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Create Questionnaire */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>New questionnaire</CardTitle>
            <CardDescription>
              Import from .xlsx / .csv or paste questions line by line.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              {formError && <Alert tone="error">{formError}</Alert>}

              <div>
                <Label htmlFor="q-title">Title</Label>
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
                  <Label htmlFor="q-customer">Customer</Label>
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

              <div>
                <Label htmlFor="q-sheet">Import spreadsheet (.xlsx / .csv)</Label>
                <input
                  ref={sheetInputRef}
                  id="q-sheet"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) =>
                    handleSpreadsheetUpload(e.target.files?.[0] ?? null)
                  }
                  className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-200 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-100"
                />
                {importedQuestions.length > 0 && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-emerald-700">
                    <span className="flex items-center gap-1.5">
                      <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Parsed {importedQuestions.length} questions from{' '}
                        {sourceFileName}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={clearSpreadsheet}
                      className="font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {importedQuestions.length === 0 && (
                <div>
                  <Label htmlFor="q-lines">Questions (one per line)</Label>
                  <Textarea
                    id="q-lines"
                    rows={5}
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
                <span>Create questionnaire</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Questionnaire List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active questionnaires ({questionnaires.length})</CardTitle>
            <CardDescription>
              Open any questionnaire to draft answers grounded in your Evidence Library and mark approvals.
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
                description="Create your first security questionnaire to track question responses, citations, and reviewer approvals."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {questionnaires.map((q) => {
                  const pct =
                    q.question_count > 0
                      ? Math.round((q.approved_count / q.question_count) * 100)
                      : 0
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
                              {q.missing_evidence_count} missing evidence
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(q.id)}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          aria-label={`Delete ${q.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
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
