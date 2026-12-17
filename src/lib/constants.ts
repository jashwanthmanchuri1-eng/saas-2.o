export const EVIDENCE_BUCKET_NAME = 'evidence-documents'

export const MAX_EVIDENCE_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export const ALLOWED_EVIDENCE_MIME_TYPES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const

export const ALLOWED_EVIDENCE_EXTENSIONS = [
  '.pdf',
  '.txt',
  '.md',
  '.csv',
  '.json',
  '.docx',
  '.xlsx',
] as const

export const ACTIVE_ORG_STORAGE_KEY = 'proofdesk.active_organization_id'
