import { z } from 'zod'
import {
  buildQuestionnaireExportWorkbook,
  questionTextSchema,
  type ParsedQuestionInput,
} from '../lib/spreadsheet'
import { requireSupabaseClient } from '../lib/supabase'
import type {
  AnswerApprovalStatus,
  EvidenceDocument,
  EvidenceExcerpt,
  Questionnaire,
  QuestionnaireAnswer,
  QuestionnaireQuestion,
  QuestionnaireStatus,
  QuestionnaireSummary,
  QuestionWithAnswer,
} from '../types/domain'
import { recordAuditEvent } from './auditService'

export {
  detectDefaultColumns,
  extractMappedQuestions,
  inspectSpreadsheetFile,
  MAX_IMPORT_QUESTIONS,
  type InvalidSpreadsheetRow,
  type MappedSpreadsheetResult,
  type ParsedQuestionInput,
  type SpreadsheetSheetData,
  type SpreadsheetWorkbookData,
} from '../lib/spreadsheet'

const questionnaireMetaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Questionnaire title is required.')
    .max(200, 'Title must be at most 200 characters.'),
  customerName: z
    .string()
    .trim()
    .max(120, 'Customer name must be at most 120 characters.')
    .optional(),
  dueDate: z.string().optional(),
})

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
    .eq('organization_id', organizationId)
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
      .eq('organization_id', organizationId)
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

/** Create a questionnaire with ordered questions and initial NEEDS_EVIDENCE answer records. */
export async function createQuestionnaire(
  input: CreateQuestionnaireInput,
): Promise<Questionnaire> {
  const metaValidation = questionnaireMetaSchema.safeParse({
    title: input.title,
    customerName: input.customerName,
    dueDate: input.dueDate,
  })
  if (!metaValidation.success) {
    throw new Error(
      metaValidation.error.issues[0]?.message ?? 'Invalid questionnaire details.',
    )
  }

  const cleanQuestions = input.questions.map((q) => {
    const parsedText = questionTextSchema.safeParse(q.questionText)
    if (!parsedText.success) {
      throw new Error(
        parsedText.error.issues[0]?.message ?? 'Invalid question text.',
      )
    }
    return {
      sectionName: q.sectionName?.trim() ? q.sectionName.trim().slice(0, 120) : null,
      questionText: parsedText.data,
    }
  })

  if (cleanQuestions.length === 0) {
    throw new Error('Add at least one valid question before creating a questionnaire.')
  }

  const supabase = requireSupabaseClient()

  const { data: questionnaire, error: qError } = await supabase
    .from('questionnaires')
    .insert({
      organization_id: input.organizationId,
      created_by: input.userId,
      title: metaValidation.data.title,
      customer_name: metaValidation.data.customerName || null,
      due_date: metaValidation.data.dueDate || null,
      source_file_name: input.sourceFileName ?? null,
      status: 'draft',
    })
    .select('*')
    .single()

  if (qError || !questionnaire) {
    throw new Error(qError?.message ?? 'Failed to create questionnaire.')
  }

  const questionRows = cleanQuestions.map((q, index) => ({
    organization_id: input.organizationId,
    questionnaire_id: questionnaire.id,
    question_index: index + 1,
    section_name: q.sectionName,
    question_text: q.questionText,
  }))

  const { data: insertedQuestions, error: itemsError } = await supabase
    .from('questionnaire_questions')
    .insert(questionRows)
    .select('*')

  if (itemsError || !insertedQuestions) {
    await supabase
      .from('questionnaires')
      .delete()
      .eq('id', questionnaire.id)
      .eq('organization_id', input.organizationId)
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
    throw new Error(
      `Questions saved, but answer initialization failed: ${ansError.message}`,
    )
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

/** Update questionnaire status or metadata (enforced by org RLS). */
export async function updateQuestionnaireStatus(
  organizationId: string,
  questionnaireId: string,
  actorUserId: string,
  status: QuestionnaireStatus,
): Promise<Questionnaire> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('questionnaires')
    .update({ status })
    .eq('id', questionnaireId)
    .eq('organization_id', organizationId)
    .select('*')
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to update questionnaire status.')
  }

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: 'questionnaire.updated',
    entityType: 'questionnaire',
    entityId: questionnaireId,
    metadata: { status },
  })

  return data
}

/** Add a new question to an existing questionnaire and initialize its answer as NEEDS_EVIDENCE. */
export async function addQuestionToQuestionnaire(input: {
  organizationId: string
  questionnaireId: string
  userId: string
  questionText: string
  sectionName?: string | null
}): Promise<QuestionWithAnswer> {
  const parsedText = questionTextSchema.safeParse(input.questionText)
  if (!parsedText.success) {
    throw new Error(
      parsedText.error.issues[0]?.message ?? 'Invalid question text.',
    )
  }

  const supabase = requireSupabaseClient()
  const { data: existing, error: maxErr } = await supabase
    .from('questionnaire_questions')
    .select('question_index')
    .eq('questionnaire_id', input.questionnaireId)
    .eq('organization_id', input.organizationId)
    .order('question_index', { ascending: false })
    .limit(1)

  if (maxErr) {
    throw new Error(maxErr.message)
  }

  const nextIndex = (existing?.[0]?.question_index ?? 0) + 1
  const cleanSection = input.sectionName?.trim()
    ? input.sectionName.trim().slice(0, 120)
    : null

  const { data: question, error: qErr } = await supabase
    .from('questionnaire_questions')
    .insert({
      organization_id: input.organizationId,
      questionnaire_id: input.questionnaireId,
      question_index: nextIndex,
      section_name: cleanSection,
      question_text: parsedText.data,
    })
    .select('*')
    .single()

  if (qErr || !question) {
    throw new Error(qErr?.message ?? 'Failed to add question.')
  }

  const { data: answer, error: aErr } = await supabase
    .from('questionnaire_answers')
    .insert({
      organization_id: input.organizationId,
      question_id: question.id,
      answer_text: null,
      approval_status: 'missing_evidence',
      source: 'manual',
      evidence_document_ids: [],
      evidence_excerpts: [],
      drafted_by: input.userId,
    })
    .select('*')
    .single()

  if (aErr) {
    throw new Error(aErr.message)
  }

  await recordAuditEvent({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: 'question.created',
    entityType: 'questionnaire_question',
    entityId: question.id,
    metadata: { questionnaire_id: input.questionnaireId },
  })

  return { question, answer }
}

/** Update an existing question's text and optional section name. */
export async function updateQuestionnaireQuestion(input: {
  organizationId: string
  questionId: string
  userId: string
  questionText: string
  sectionName?: string | null
}): Promise<QuestionnaireQuestion> {
  const parsedText = questionTextSchema.safeParse(input.questionText)
  if (!parsedText.success) {
    throw new Error(
      parsedText.error.issues[0]?.message ?? 'Invalid question text.',
    )
  }

  const cleanSection = input.sectionName?.trim()
    ? input.sectionName.trim().slice(0, 120)
    : null

  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('questionnaire_questions')
    .update({
      question_text: parsedText.data,
      section_name: cleanSection,
    })
    .eq('id', input.questionId)
    .eq('organization_id', input.organizationId)
    .select('*')
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to update question.')
  }

  await recordAuditEvent({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: 'question.updated',
    entityType: 'questionnaire_question',
    entityId: data.id,
  })

  return data
}

/** Delete an individual question and its associated answer. */
export async function deleteQuestionnaireQuestion(input: {
  organizationId: string
  questionId: string
  userId: string
}): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase
    .from('questionnaire_questions')
    .delete()
    .eq('id', input.questionId)
    .eq('organization_id', input.organizationId)

  if (error) {
    throw new Error(error.message)
  }

  await recordAuditEvent({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: 'question.deleted',
    entityType: 'questionnaire_question',
    entityId: input.questionId,
  })
}

export interface SaveAnswerInput {
  organizationId: string
  questionId: string
  userId: string
  answerText: string
  approvalStatus: AnswerApprovalStatus
  evidenceDocumentIds: string[]
  availableOrgEvidenceIds: string[]
  evidenceExcerpts?: EvidenceExcerpt[]
}

/** Save or approve a questionnaire answer with explicit org-scoped evidence grounding checks. */
export async function saveQuestionAnswer(
  input: SaveAnswerInput,
): Promise<QuestionnaireAnswer> {
  const trimmedAnswer = input.answerText.trim()

  // Never trust or invent evidence IDs outside the active organization's verified docs
  const allowedEvidenceSet = new Set(input.availableOrgEvidenceIds)
  const verifiedDocIds = Array.from(
    new Set(input.evidenceDocumentIds.filter((id) => allowedEvidenceSet.has(id))),
  )

  if (input.approvalStatus === 'approved') {
    if (trimmedAnswer.length === 0) {
      throw new Error('Cannot approve an empty answer.')
    }
    if (verifiedDocIds.length === 0) {
      throw new Error(
        'Cannot approve an unsupported answer. Link at least one evidence document or mark it NEEDS_EVIDENCE.',
      )
    }
  }

  const effectiveStatus: AnswerApprovalStatus =
    verifiedDocIds.length === 0 && trimmedAnswer.length === 0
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
        evidence_document_ids: verifiedDocIds,
        evidence_excerpts: (input.evidenceExcerpts ?? []).filter((ex) =>
          allowedEvidenceSet.has(ex.document_id),
        ),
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
      evidence_count: verifiedDocIds.length,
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

/** Export questionnaire questions, answers, statuses, and evidence refs to an Excel (.xlsx) file in original order. */
export async function exportQuestionnaireToExcel(params: {
  organizationId: string
  actorUserId: string
  questionnaire: Questionnaire
  items: QuestionWithAnswer[]
  evidenceDocs: EvidenceDocument[]
}): Promise<string> {
  const { fileName, workbookBytes } = await buildQuestionnaireExportWorkbook({
    questionnaire: params.questionnaire,
    items: params.items,
    evidenceDocs: params.evidenceDocs,
  })

  const blob = new Blob([workbookBytes as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  await recordAuditEvent({
    organizationId: params.organizationId,
    actorUserId: params.actorUserId,
    action: 'questionnaire.exported',
    entityType: 'questionnaire',
    entityId: params.questionnaire.id,
    metadata: {
      question_count: params.items.length,
    },
  })

  return fileName
}

export interface OrganizationSecurityQuestion {
  id: string
  question_text: string
  approval_status: AnswerApprovalStatus
}

/**
 * Fetches all questions and their current approval status for the active organization.
 * Used by the ProofGap Readiness Analyzer to compute real evidence coverage by security domain.
 */
export async function listOrganizationSecurityQuestions(
  organizationId: string,
): Promise<OrganizationSecurityQuestion[]> {
  const supabase = requireSupabaseClient()

  const { data: questions, error: qError } = await supabase
    .from('questionnaire_questions')
    .select('id, question_text')
    .eq('organization_id', organizationId)

  if (qError) {
    throw new Error(qError.message)
  }

  if (!questions || questions.length === 0) {
    return []
  }

  const questionIds = questions.map((q) => q.id)
  const { data: answers, error: aError } = await supabase
    .from('questionnaire_answers')
    .select('question_id, approval_status')
    .eq('organization_id', organizationId)
    .in('question_id', questionIds)

  if (aError) {
    throw new Error(aError.message)
  }

  const statusByQuestionId = new Map<string, AnswerApprovalStatus>()
  for (const answer of answers ?? []) {
    statusByQuestionId.set(answer.question_id, answer.approval_status)
  }

  return questions.map((question) => ({
    id: question.id,
    question_text: question.question_text,
    approval_status: statusByQuestionId.get(question.id) ?? 'missing_evidence',
  }))
}

/**
 * Fetches approved answers across all questionnaires in the active organization
 * so teams can reuse verified responses in new customer questionnaires.
 */
export async function listApprovedAnswerLibrary(
  organizationId: string,
): Promise<
  Array<{
    question_id: string
    questionnaire_id: string
    questionnaire_title: string
    question_text: string
    answer_text: string
    updated_at: string
  }>
> {
  const supabase = requireSupabaseClient()

  const { data: answers, error: aError } = await supabase
    .from('questionnaire_answers')
    .select('question_id, answer_text, updated_at')
    .eq('organization_id', organizationId)
    .eq('approval_status', 'approved')
    .not('answer_text', 'is', null)

  if (aError) {
    throw new Error(aError.message)
  }

  const nonEmptyAnswers = (answers ?? []).filter(
    (row): row is { question_id: string; answer_text: string; updated_at: string } =>
      typeof row.answer_text === 'string' && row.answer_text.trim().length > 0,
  )

  if (nonEmptyAnswers.length === 0) {
    return []
  }

  const questionIds = nonEmptyAnswers.map((a) => a.question_id)
  const { data: questions, error: qError } = await supabase
    .from('questionnaire_questions')
    .select('id, questionnaire_id, question_text')
    .eq('organization_id', organizationId)
    .in('id', questionIds)

  if (qError) {
    throw new Error(qError.message)
  }

  const questionnaireIds = Array.from(
    new Set((questions ?? []).map((q) => q.questionnaire_id)),
  )
  const titleById = new Map<string, string>()

  if (questionnaireIds.length > 0) {
    const { data: questionnaires, error: qnError } = await supabase
      .from('questionnaires')
      .select('id, title')
      .eq('organization_id', organizationId)
      .in('id', questionnaireIds)

    if (qnError) {
      throw new Error(qnError.message)
    }

    for (const qn of questionnaires ?? []) {
      titleById.set(qn.id, qn.title)
    }
  }

  const questionById = new Map(
    (questions ?? []).map((q) => [q.id, q]),
  )

  return nonEmptyAnswers
    .map((answer) => {
      const question = questionById.get(answer.question_id)
      if (!question) return null
      return {
        question_id: answer.question_id,
        questionnaire_id: question.questionnaire_id,
        questionnaire_title: titleById.get(question.questionnaire_id) ?? 'Previous questionnaire',
        question_text: question.question_text,
        answer_text: answer.answer_text,
        updated_at: answer.updated_at,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
}

export interface ServerAiDraftResult {
  status: 'needs_review' | 'missing_evidence'
  draft_answer: string
  cited_document_ids: string[]
  confidence_score: number
  confidence_label: 'high' | 'medium' | 'low'
  reason: string
}

/**
 * Generates an evidence-grounded draft answer strictly via the server-side Worker (/api/ai/draft-answer).
 * Never exposes AI API keys in the browser and never auto-approves AI output.
 */
export async function generateServerAiDraft(params: {
  organizationId: string
  questionText: string
  sectionName?: string | null
}): Promise<ServerAiDraftResult> {
  const supabase = requireSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.access_token) {
    throw new Error('Sign in required to use Server AI drafting.')
  }

  const response = await fetch('/api/ai/draft-answer', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      organization_id: params.organizationId,
      question_text: params.questionText,
      section_name: params.sectionName ?? undefined,
    }),
  })

  const payload = (await response.json().catch(() => null)) as
    | (Partial<ServerAiDraftResult> & { error?: string })
    | null

  if (!response.ok) {
    throw new Error(
      payload?.error ?? `Server AI request failed (${response.status}).`,
    )
  }

  const cited = Array.isArray(payload?.cited_document_ids)
    ? payload.cited_document_ids
    : []
  const score =
    typeof payload?.confidence_score === 'number' &&
    Number.isFinite(payload.confidence_score)
      ? Math.round(Math.max(0, Math.min(100, payload.confidence_score)))
      : payload?.status === 'needs_review'
        ? cited.length >= 2
          ? 88
          : cited.length === 1
            ? 74
            : 58
        : 0
  const label: 'high' | 'medium' | 'low' =
    payload?.confidence_label === 'high' ||
    payload?.confidence_label === 'medium' ||
    payload?.confidence_label === 'low'
      ? payload.confidence_label
      : score >= 80
        ? 'high'
        : score >= 55
          ? 'medium'
          : 'low'

  return {
    status: payload?.status === 'needs_review' ? 'needs_review' : 'missing_evidence',
    draft_answer: payload?.draft_answer ?? '',
    cited_document_ids: cited,
    confidence_score: score,
    confidence_label: label,
    reason:
      payload?.reason ??
      'Review the generated response before saving or approving.',
  }
}
