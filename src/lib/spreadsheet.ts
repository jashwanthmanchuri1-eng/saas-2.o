import { z } from 'zod'
import { sanitizeFileName } from './utils.ts'
import type {
  AnswerApprovalStatus,
  EvidenceDocument,
  Questionnaire,
  QuestionWithAnswer,
} from '../types/domain.ts'

export const MAX_IMPORT_QUESTIONS = 500
export const MAX_SPREADSHEET_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export interface ParsedQuestionInput {
  sectionName: string | null
  questionText: string
}

export interface SpreadsheetSheetData {
  name: string
  headers: string[]
  rows: Record<string, unknown>[]
}

export interface SpreadsheetWorkbookData {
  fileName: string
  sheets: SpreadsheetSheetData[]
}

export interface InvalidSpreadsheetRow {
  rowNumber: number
  reason: string
  preview: string
}

export interface MappedSpreadsheetResult {
  validQuestions: Array<ParsedQuestionInput & { rowNumber: number }>
  invalidRows: InvalidSpreadsheetRow[]
  truncatedCount: number
}

export const questionTextSchema = z
  .string()
  .trim()
  .min(3, 'Question text must be at least 3 characters.')
  .max(2000, 'Question text must be at most 2000 characters.')

/** Inspect an uploaded .xlsx, .xls, or .csv file and extract sheets, headers, and rows. */
export async function inspectSpreadsheetFile(
  file: Pick<File, 'name' | 'size' | 'arrayBuffer'>,
): Promise<SpreadsheetWorkbookData> {
  const lower = file.name.toLowerCase()
  if (
    !lower.endsWith('.xlsx') &&
    !lower.endsWith('.xls') &&
    !lower.endsWith('.csv')
  ) {
    throw new Error('Unsupported file format. Upload a .xlsx, .xls, or .csv file.')
  }

  if (file.size <= 0) {
    throw new Error('The selected spreadsheet is empty.')
  }

  if (file.size > MAX_SPREADSHEET_SIZE_BYTES) {
    throw new Error('Spreadsheet exceeds the 10 MB size limit.')
  }

  const XLSX = await import('xlsx')
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })

  if (workbook.SheetNames.length === 0) {
    throw new Error('The spreadsheet contains no sheets.')
  }

  const sheets: SpreadsheetSheetData[] = []

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) continue

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    })

    if (rows.length === 0) continue

    const headerSet = new Set<string>()
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        headerSet.add(key)
      }
    }

    const headers = Array.from(headerSet)
    if (headers.length > 0) {
      sheets.push({
        name: sheetName,
        headers,
        rows,
      })
    }
  }

  if (sheets.length === 0) {
    throw new Error('No tabular rows with headers found in the spreadsheet.')
  }

  return {
    fileName: file.name,
    sheets,
  }
}

/** Suggest default question and section column names from spreadsheet headers. */
export function detectDefaultColumns(headers: string[]): {
  questionColumn: string
  sectionColumn: string | null
} {
  const questionColumn =
    headers.find((h) =>
      /question|prompt|requirement|control|query|ask/i.test(h),
    ) ??
    headers[0] ??
    ''

  const sectionColumn =
    headers.find(
      (h) =>
        h !== questionColumn &&
        /section|category|domain|topic|group|area/i.test(h),
    ) ?? null

  return { questionColumn, sectionColumn }
}

/** Extract and validate questions from a sheet using user-selected column mappings. */
export function extractMappedQuestions(
  sheet: SpreadsheetSheetData,
  mapping: {
    questionColumn: string
    sectionColumn: string | null
  },
): MappedSpreadsheetResult {
  if (!mapping.questionColumn || !sheet.headers.includes(mapping.questionColumn)) {
    throw new Error('Select a valid question column before importing.')
  }

  const validQuestions: Array<ParsedQuestionInput & { rowNumber: number }> = []
  const invalidRows: InvalidSpreadsheetRow[] = []
  let truncatedCount = 0

  sheet.rows.forEach((row, index) => {
    const rowNumber = index + 2 // Header is row 1
    const rawQ = String(row[mapping.questionColumn] ?? '').trim()
    const rawSection = mapping.sectionColumn
      ? String(row[mapping.sectionColumn] ?? '').trim()
      : ''

    const hasAnyValue = Object.values(row).some(
      (val) => String(val ?? '').trim().length > 0,
    )
    if (!hasAnyValue) {
      invalidRows.push({
        rowNumber,
        reason: 'Empty row',
        preview: '(blank row)',
      })
      return
    }

    const parsedQ = questionTextSchema.safeParse(rawQ)
    if (!parsedQ.success) {
      invalidRows.push({
        rowNumber,
        reason: parsedQ.error.issues[0]?.message ?? 'Invalid question text.',
        preview: rawQ || '(missing question cell)',
      })
      return
    }

    if (validQuestions.length >= MAX_IMPORT_QUESTIONS) {
      truncatedCount += 1
      return
    }

    validQuestions.push({
      rowNumber,
      sectionName: rawSection.length > 0 ? rawSection.slice(0, 120) : null,
      questionText: parsedQ.data,
    })
  })

  return {
    validQuestions,
    invalidRows,
    truncatedCount,
  }
}

const EXPORT_STATUS_LABEL: Record<AnswerApprovalStatus, string> = {
  missing_evidence: 'NEEDS_EVIDENCE',
  draft: 'DRAFT',
  needs_review: 'PENDING_REVIEW',
  approved: 'APPROVED',
}

/** Build an ordered Excel workbook buffer for questionnaire questions, answers, and evidence refs. */
export async function buildQuestionnaireExportWorkbook(params: {
  questionnaire: Pick<Questionnaire, 'title'>
  items: QuestionWithAnswer[]
  evidenceDocs: Pick<EvidenceDocument, 'id' | 'title' | 'file_name'>[]
}): Promise<{ fileName: string; workbookBytes: Uint8Array }> {
  const XLSX = await import('xlsx')

  const docMap = new Map(params.evidenceDocs.map((doc) => [doc.id, doc]))
  const orderedItems = [...params.items].sort(
    (a, b) => a.question.question_index - b.question.question_index,
  )

  const rows = orderedItems.map(({ question, answer }) => {
    const status: AnswerApprovalStatus =
      answer?.approval_status ?? 'missing_evidence'
    const evidenceTitles = (answer?.evidence_document_ids ?? [])
      .map((id) => {
        const doc = docMap.get(id)
        return doc ? `${doc.title} (${doc.file_name})` : null
      })
      .filter((v): v is string => Boolean(v))
      .join('; ')

    return {
      '#': question.question_index,
      Section: question.section_name ?? '',
      Question: question.question_text,
      Answer: answer?.answer_text ?? '',
      Status: EXPORT_STATUS_LABEL[status],
      'Evidence References': evidenceTitles,
      'Approved At': answer?.approved_at
        ? new Date(answer.approved_at).toISOString()
        : '',
    }
  })

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 52 },
    { wch: 58 },
    { wch: 16 },
    { wch: 36 },
    { wch: 24 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Questionnaire')

  const baseFileName = sanitizeFileName(params.questionnaire.title).replace(
    /\.xlsx$/i,
    '',
  )
  const fileName = `${baseFileName || 'questionnaire'}-responses.xlsx`
  const workbookBytes = XLSX.write(workbook, {
    type: 'array',
    bookType: 'xlsx',
  }) as Uint8Array

  return { fileName, workbookBytes }
}
