import { AlertTriangle, CheckCircle2, FileSpreadsheet, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Label } from '../../components/ui/Label'
import {
  detectDefaultColumns,
  extractMappedQuestions,
  inspectSpreadsheetFile,
  MAX_IMPORT_QUESTIONS,
  type ParsedQuestionInput,
  type SpreadsheetWorkbookData,
} from '../../services/questionnaireService'

export interface SpreadsheetImporterProps {
  onQuestionsChange: (
    questions: ParsedQuestionInput[],
    sourceFileName: string | null,
  ) => void
  onSuggestedTitle?: (suggestedTitle: string) => void
}

export function SpreadsheetImporter({
  onQuestionsChange,
  onSuggestedTitle,
}: SpreadsheetImporterProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [workbook, setWorkbook] = useState<SpreadsheetWorkbookData | null>(null)
  const [selectedSheetName, setSelectedSheetName] = useState<string>('')
  const [questionColumn, setQuestionColumn] = useState<string>('')
  const [sectionColumn, setSectionColumn] = useState<string>('')
  const [parseError, setParseError] = useState<string | null>(null)
  const [parsing, setParsing] = useState(false)
  const [showInvalidRows, setShowInvalidRows] = useState(false)

  const activeSheet = useMemo(
    () =>
      workbook?.sheets.find((s) => s.name === selectedSheetName) ??
      workbook?.sheets[0] ??
      null,
    [workbook, selectedSheetName],
  )

  const mappingResult = useMemo(() => {
    if (!activeSheet || !questionColumn) return null
    try {
      return extractMappedQuestions(activeSheet, {
        questionColumn,
        sectionColumn: sectionColumn || null,
      })
    } catch {
      return null
    }
  }, [activeSheet, questionColumn, sectionColumn])

  const emitMappedQuestions = (
    sheet: SpreadsheetSheetParam | null,
    qCol: string,
    sCol: string,
    fileName: string | null,
  ) => {
    if (!sheet || !qCol || !fileName) {
      onQuestionsChange([], null)
      return
    }
    try {
      const res = extractMappedQuestions(sheet, {
        questionColumn: qCol,
        sectionColumn: sCol || null,
      })
      onQuestionsChange(
        res.validQuestions.map((q) => ({
          sectionName: q.sectionName,
          questionText: q.questionText,
        })),
        fileName,
      )
    } catch {
      onQuestionsChange([], null)
    }
  }

  type SpreadsheetSheetParam = NonNullable<typeof activeSheet>

  const handleFileSelected = async (file: File | null) => {
    setParseError(null)
    setShowInvalidRows(false)

    if (!file) {
      setWorkbook(null)
      setSelectedSheetName('')
      setQuestionColumn('')
      setSectionColumn('')
      onQuestionsChange([], null)
      return
    }

    setParsing(true)
    try {
      const data = await inspectSpreadsheetFile(file)
      const firstSheet = data.sheets[0]
      if (!firstSheet) {
        throw new Error('No readable sheets found.')
      }

      const defaults = detectDefaultColumns(firstSheet.headers)
      setWorkbook(data)
      setSelectedSheetName(firstSheet.name)
      setQuestionColumn(defaults.questionColumn)
      setSectionColumn(defaults.sectionColumn ?? '')

      if (onSuggestedTitle) {
        onSuggestedTitle(file.name.replace(/\.[^.]+$/, ''))
      }

      emitMappedQuestions(
        firstSheet,
        defaults.questionColumn,
        defaults.sectionColumn ?? '',
        data.fileName,
      )
    } catch (err) {
      setWorkbook(null)
      setSelectedSheetName('')
      setQuestionColumn('')
      setSectionColumn('')
      onQuestionsChange([], null)
      setParseError(
        err instanceof Error ? err.message : 'Unable to parse spreadsheet.',
      )
    } finally {
      setParsing(false)
    }
  }

  const handleSheetChange = (nextSheetName: string) => {
    setSelectedSheetName(nextSheetName)
    const nextSheet =
      workbook?.sheets.find((s) => s.name === nextSheetName) ?? null
    if (!nextSheet || !workbook) return

    const defaults = detectDefaultColumns(nextSheet.headers)
    setQuestionColumn(defaults.questionColumn)
    setSectionColumn(defaults.sectionColumn ?? '')
    emitMappedQuestions(
      nextSheet,
      defaults.questionColumn,
      defaults.sectionColumn ?? '',
      workbook.fileName,
    )
  }

  const handleQuestionColChange = (nextCol: string) => {
    setQuestionColumn(nextCol)
    if (sectionColumn === nextCol) {
      setSectionColumn('')
      emitMappedQuestions(activeSheet, nextCol, '', workbook?.fileName ?? null)
    } else {
      emitMappedQuestions(
        activeSheet,
        nextCol,
        sectionColumn,
        workbook?.fileName ?? null,
      )
    }
  }

  const handleSectionColChange = (nextCol: string) => {
    setSectionColumn(nextCol)
    emitMappedQuestions(
      activeSheet,
      questionColumn,
      nextCol,
      workbook?.fileName ?? null,
    )
  }

  const handleClear = () => {
    setWorkbook(null)
    setSelectedSheetName('')
    setQuestionColumn('')
    setSectionColumn('')
    setParseError(null)
    setShowInvalidRows(false)
    if (inputRef.current) {
      inputRef.current.value = ''
    }
    onQuestionsChange([], null)
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="q-sheet-upload">
          Spreadsheet file (.xlsx, .xls, .csv)
        </Label>
        <input
          ref={inputRef}
          id="q-sheet-upload"
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
          className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-200 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-100"
        />
      </div>

      {parsing && (
        <p className="text-xs text-slate-500">Reading spreadsheet columns...</p>
      )}

      {parseError && <Alert tone="error">{parseError}</Alert>}

      {workbook && activeSheet && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-800 truncate">
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="truncate">{workbook.fileName}</span>
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>

          {workbook.sheets.length > 1 && (
            <div>
              <Label htmlFor="q-sheet-select">Worksheet</Label>
              <select
                id="q-sheet-select"
                value={activeSheet.name}
                onChange={(e) => handleSheetChange(e.target.value)}
                className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
              >
                {workbook.sheets.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.rows.length} rows)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <Label htmlFor="q-col-question">Question column *</Label>
              <select
                id="q-col-question"
                value={questionColumn}
                onChange={(e) => handleQuestionColChange(e.target.value)}
                className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
              >
                {activeSheet.headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="q-col-section">Section column (optional)</Label>
              <select
                id="q-col-section"
                value={sectionColumn}
                onChange={(e) => handleSectionColChange(e.target.value)}
                className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
              >
                <option value="">None</option>
                {activeSheet.headers
                  .filter((h) => h !== questionColumn)
                  .map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {mappingResult && (
            <div className="space-y-2 border-t border-slate-200/80 pt-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{mappingResult.validQuestions.length} valid questions</span>
                </span>
                {mappingResult.invalidRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowInvalidRows((prev) => !prev)}
                    className="inline-flex items-center gap-1 font-medium text-amber-700 hover:underline cursor-pointer"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>
                      {mappingResult.invalidRows.length} skipped/invalid rows
                    </span>
                  </button>
                )}
              </div>

              {mappingResult.truncatedCount > 0 && (
                <Alert tone="warning">
                  Reached max import limit ({MAX_IMPORT_QUESTIONS}).{' '}
                  {mappingResult.truncatedCount} additional rows were omitted.
                </Alert>
              )}

              {showInvalidRows && mappingResult.invalidRows.length > 0 && (
                <div className="max-h-28 overflow-y-auto rounded-md border border-amber-200 bg-amber-50/70 p-2 text-[11px] text-amber-900">
                  <ul className="space-y-1">
                    {mappingResult.invalidRows.slice(0, 20).map((row) => (
                      <li key={row.rowNumber}>
                        <strong>Row {row.rowNumber}:</strong> {row.reason} (
                        <span className="italic">{row.preview.slice(0, 40)}</span>
                        )
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {mappingResult.validQuestions.length > 0 ? (
                <div className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white p-2">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Preview ({Math.min(mappingResult.validQuestions.length, 20)}{' '}
                    of {mappingResult.validQuestions.length})
                  </p>
                  <ul className="divide-y divide-slate-100 text-xs">
                    {mappingResult.validQuestions.slice(0, 20).map((q, idx) => (
                      <li key={`${q.rowNumber}-${idx}`} className="py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono text-slate-400">
                            #{idx + 1}
                          </span>
                          {q.sectionName && (
                            <Badge tone="neutral" className="text-[10px]">
                              {q.sectionName}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-700">
                          {q.questionText}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <Alert tone="warning">
                  No valid questions matched the selected column. Choose another Question column above.
                </Alert>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
