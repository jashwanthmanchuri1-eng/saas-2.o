import { requireSupabaseClient } from '../lib/supabase'
import type {
  AnswerApprovalStatus,
  EvidenceExcerpt,
  Questionnaire,
  QuestionnaireAnswer,
  QuestionnaireSummary,
  QuestionWithAnswer,
} from '../types/domain'
import { recordAuditEvent } from './auditService'

export interface ParsedQuestionInput {
  sectionName: string | null
  questionText: string
}

const MAX_IMPORT_QUESTIONS = 500

/** Parse questions from an uploaded .xlsx or .csv questionnaire spreadsheet. */
export async function parseQuestionsFromSpreadsheet(
  file: File,
): Promise<ParsedQuestionInput[]> {
  const XLSX = await import('xlsx')
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) {
    throw new Error('The spreadsheet contains no sheets.')
  }

  const sheet = workbook.Sheets[firstSheetName]
  if (!sheet) {
    throw new Error('Unable to read the first sheet of the spreadsheet.')
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  })

  if (rows.length === 0) {
    throw new Error('No rows found in the uploaded spreadsheet.')
  }

  const parsed: ParsedQuestionInput[] = []

  for (const row of rows) {
    const entries = Object.entries(row)
    const questionEntry = entries.find(([key]) =>
      /question|prompt|requirement|control/i.test(key),
    )
    const sectionEntry = entries.find(([key]) =>
      /section|category|domain|topic/i.test(key),
    )

    const fallbackEntry = entries.find(
      ([, val]) => typeof val === 'string' && val.trim().length >= 3,
    )

    const rawQuestion = String(
      questionEntry?.[1] ?? fallbackEntry?.[1] ?? '',
    ).trim()
    const rawSection = sectionEntry ? String(sectionEntry[1]).trim() : ''

    if (rawQuestion.length >= 3) {
      parsed.push({
        sectionName: rawSection.length > 0 ? rawSection.slice(0, 120) : null,
        questionText: rawQuestion,
      })
    }

    if (parsed.length >= MAX_IMPORT_QUESTIONS) {
      break
    }
  }

  if (parsed.length === 0) {
    throw new Error(
      'No valid questions found. Include a "Question" column with at least 3 characters per row.',
    )
  }

  return parsed
}

/** List questionnaires for the active organization with answer status summaries. */
export async function listQuestionnaires(
  organizationId: string,
): Promise<QuestionnaireSummary[]> {
  const supabase = requireSupabaseClient()

  const { data: questionnaires, error } = await supabase
    .from('questionnaires')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  if (!questionnaires || questionnaires.length === 0) {
    return []
  }

  const questionnaireIds = questionnaires.map((q) => q.id)
  const { data: questions, error: qError } = await supabase
    .from('questionnaire_questions')
    .select('id, questionnaire_id')
    .in('questionnaire_id', questionnaireIds)

  if (qError) {
    throw new Error(qError.message)
  }

  const questionIds = (questions ?? []).map((q) => q.id)
  const answersByQuestionId = new Map<string, AnswerApprovalStatus>()

  if (questionIds.length > 0) {
    const { data: answers, error: aError } = await supabase
      .from('questionnaire_answers')
      .select('question_id, approval_status')
      .in('question_id', questionIds)

    if (aError) {
      throw new Error(aError.message)
    }

    for (const answer of answers ?? []) {
      answersByQuestionId.set(answer.question_id, answer.approval_status)
    }
  }

  const questionsByQuestionnaire = new Map<string, string[]>()
  for (const question of questions ?? []) {
    const list = questionsByQuestionnaire.get(question.questionnaire_id) ?? []
    list.push(question.id)
    questionsByQuestionnaire.set(question.questionnaire_id, list)
  }

  return questionnaires.map((questionnaire) => {
    const qIds = questionsByQuestionnaire.get(questionnaire.id) ?? []
    let approvedCount = 0
    let missingEvidenceCount = 0

    for (const qId of qIds) {
      const status = answersByQuestionId.get(qId) ?? 'missing_evidence'
      if (status === 'approved') approvedCount += 1
      if (status === 'missing_evidence') missingEvidenceCount += 1
    }

    return {
      ...questionnaire,
      question_count: qIds.length,
      approved_count: approvedCount,
      missing_evidence_count: missingEvidenceCount,
    }
  })
}

export interface CreateQuestionnaireInput {
  organizationId: string
  userId: string
  title: string
  customerName?: string
  dueDate?: string
  sourceFileName?: string | null
  questions: ParsedQuestionInput[]
}

/** Create a questionnaire with ordered questions and initial missing-evidence answer records. */
export async function createQuestionnaire(
  input: CreateQuestionnaireInput,
): Promise<Questionnaire> {
  if (input.questions.length === 0) {
    throw new Error('Add at least one question before creating a questionnaire.')
  }

  const supabase = requireSupabaseClient()

  const { data: questionnaire, error: qError } = await supabase
    .from('questionnaires')
    .insert({
      organization_id: input.organizationId,
      created_by: input.userId,
      title: input.title.trim(),
      customer_name: input.customerName?.trim() || null,
      due_date: input.dueDate || null,
      source_file_name: input.sourceFileName ?? null,
      status: 'draft',
    })
    .select('*')
    .single()

  if (qError || !questionnaire) {
    throw new Error(qError?.message ?? 'Failed to create questionnaire.')
  }

  const questionRows = input.questions.map((q, index) => ({
    organization_id: input.organizationId,
    questionnaire_id: questionnaire.id,
    question_index: index + 1,
    section_name: q.sectionName,
    question_text: q.questionText.trim(),
  }))

  const { data: insertedQuestions, error: itemsError } = await supabase
    .from('questionnaire_questions')
    .insert(questionRows)
    .select('*')

  if (itemsError || !insertedQuestions) {
    await supabase.from('questionnaires').delete().eq('id', questionnaire.id)
    throw new Error(itemsError?.message ?? 'Failed to save questions.')
  }

  const initialAnswers = insertedQuestions.map((q) => ({
    organization_id: input.organizationId,
    question_id: q.id,
    answer_text: null,
    approval_status: 'missing_evidence' as const,
    source: 'manual' as const,
    evidence_document_ids: [],
    evidence_excerpts: [],
    drafted_by: input.userId,
  }))

  const { error: ansError } = await supabase
    .from('questionnaire_answers')
    .insert(initialAnswers)

  if (ansError) {
    throw new Error(`Questions saved, but answer initialization failed: ${ansError.message}`)
  }

  await recordAuditEvent({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: 'questionnaire.created',
    entityType: 'questionnaire',
    entityId: questionnaire.id,
    metadata: {
      question_count: insertedQuestions.length,
    },
  })

  return questionnaire
}

export interface QuestionnaireDetail {
  questionnaire: Questionnaire
  items: QuestionWithAnswer[]
}

/** Load a questionnaire with ordered questions and their current answers. */
export async function getQuestionnaireDetail(
  organizationId: string,
  questionnaireId: string,
): Promise<QuestionnaireDetail> {
  const supabase = requireSupabaseClient()

  const { data: questionnaire, error: qError } = await supabase
    .from('questionnaires')
    .select('*')
    .eq('id', questionnaireId)
    .eq('organization_id', organizationId)
    .single()

  if (qError || !questionnaire) {
    throw new Error(qError?.message ?? 'Questionnaire not found.')
  }

  const { data: questions, error: itemsError } = await supabase
    .from('questionnaire_questions')
    .select('*')
    .eq('questionnaire_id', questionnaireId)
    .eq('organization_id', organizationId)
    .order('question_index', { ascending: true })

  if (itemsError) {
    throw new Error(itemsError.message)
  }

  const questionIds = (questions ?? []).map((q) => q.id)
  const answerByQuestionId = new Map<string, QuestionnaireAnswer>()

  if (questionIds.length > 0) {
    const { data: answers, error: ansError } = await supabase
      .from('questionnaire_answers')
      .select('*')
      .in('question_id', questionIds)
      .eq('organization_id', organizationId)

    if (ansError) {
      throw new Error(ansError.message)
    }

    for (const answer of answers ?? []) {
      answerByQuestionId.set(answer.question_id, answer)
    }
  }

  return {
    questionnaire,
    items: (questions ?? []).map((question) => ({
      question,
      answer: answerByQuestionId.get(question.id) ?? null,
    })),
  }
}

export interface SaveAnswerInput {
  organizationId: string
  questionId: string
  userId: string
  answerText: string
  approvalStatus: AnswerApprovalStatus
  evidenceDocumentIds: string[]
  evidenceExcerpts?: EvidenceExcerpt[]
}

/** Save or approve a questionnaire answer with explicit evidence grounding checks. */
export async function saveQuestionAnswer(
  input: SaveAnswerInput,
): Promise<QuestionnaireAnswer> {
  const trimmedAnswer = input.answerText.trim()

  if (input.approvalStatus === 'approved') {
    if (trimmedAnswer.length === 0) {
      throw new Error('Cannot approve an empty answer.')
    }
    if (input.evidenceDocumentIds.length === 0) {
      throw new Error(
        'Cannot approve an answer without at least one supporting evidence document.',
      )
    }
  }

  const effectiveStatus: AnswerApprovalStatus =
    input.evidenceDocumentIds.length === 0 && trimmedAnswer.length === 0
      ? 'missing_evidence'
      : input.approvalStatus

  const isApproving = effectiveStatus === 'approved'
  const supabase = requireSupabaseClient()

  const { data, error } = await supabase
    .from('questionnaire_answers')
    .upsert(
      {
        organization_id: input.organizationId,
        question_id: input.questionId,
        answer_text: trimmedAnswer.length > 0 ? trimmedAnswer : null,
        approval_status: effectiveStatus,
        source: 'manual',
        evidence_document_ids: input.evidenceDocumentIds,
        evidence_excerpts: input.evidenceExcerpts ?? [],
        drafted_by: input.userId,
        approved_by: isApproving ? input.userId : null,
        approved_at: isApproving ? new Date().toISOString() : null,
      },
      { onConflict: 'question_id' },
    )
    .select('*')
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to save answer.')
  }

  await recordAuditEvent({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: isApproving ? 'answer.approved' : 'answer.updated',
    entityType: 'questionnaire_answer',
    entityId: data.id,
    metadata: {
      approval_status: effectiveStatus,
      evidence_count: input.evidenceDocumentIds.length,
    },
  })

  return data
}

/** Delete a questionnaire and its cascading questions/answers. */
export async function deleteQuestionnaire(
  organizationId: string,
  questionnaireId: string,
  actorUserId: string,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase
    .from('questionnaires')
    .delete()
    .eq('id', questionnaireId)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(error.message)
  }

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: 'questionnaire.deleted',
    entityType: 'questionnaire',
    entityId: questionnaireId,
  })
}

export interface ServerAiDraftStatus {
  available: boolean
  message: string
}

/**
 * Checks whether a server-side AI drafting Edge Function is configured.
 * AI drafting must run strictly server-side with grounded evidence and never auto-approve.
 */
export function getServerAiDraftStatus(): ServerAiDraftStatus {
  return {
    available: false,
    message:
      'Server-side AI drafting is not deployed yet. Deploy a Supabase Edge Function with your AI provider key in Supabase Secrets to generate grounded drafts (AI drafts remain unapproved until reviewed).',
  }
}
