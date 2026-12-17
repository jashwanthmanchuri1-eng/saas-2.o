import {
  ALLOWED_EVIDENCE_EXTENSIONS,
  ALLOWED_EVIDENCE_MIME_TYPES,
  EVIDENCE_BUCKET_NAME,
  MAX_EVIDENCE_FILE_SIZE_BYTES,
} from '../lib/constants'
import { requireSupabaseClient } from '../lib/supabase'
import { sanitizeFileName } from '../lib/utils'
import type { EvidenceDocument } from '../types/domain'
import { recordAuditEvent } from './auditService'

const EXTENSION_MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.csv': 'text/csv',
  '.json': 'application/json',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx':
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export type FileValidationResult =
  | { valid: true; resolvedMimeType: string }
  | { valid: false; error: string }

/** Validate file extension, MIME type, and size prior to private bucket upload. */
export function validateEvidenceFile(file: File): FileValidationResult {
  if (file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' }
  }

  if (file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 10 MB maximum upload limit.',
    }
  }

  const lowerName = file.name.toLowerCase()
  const matchedExt = ALLOWED_EVIDENCE_EXTENSIONS.find((ext) =>
    lowerName.endsWith(ext),
  )

  if (!matchedExt) {
    return {
      valid: false,
      error: `Unsupported file extension. Allowed: ${ALLOWED_EVIDENCE_EXTENSIONS.join(', ')}`,
    }
  }

  const allowedSet = new Set<string>(ALLOWED_EVIDENCE_MIME_TYPES)
  const resolvedMimeType = allowedSet.has(file.type)
    ? file.type
    : EXTENSION_MIME_MAP[matchedExt]

  if (!resolvedMimeType || !allowedSet.has(resolvedMimeType)) {
    return { valid: false, error: 'Unsupported file MIME type.' }
  }

  return { valid: true, resolvedMimeType }
}

/** List all evidence document metadata rows for the active organization. */
export async function listEvidenceDocuments(
  organizationId: string,
): Promise<EvidenceDocument[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('evidence_documents')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return data ?? []
}

export interface UploadEvidenceInput {
  organizationId: string
  userId: string
  title: string
  file: File
}

/** Upload an evidence document to private Storage and persist metadata in PostgreSQL. */
export async function uploadEvidenceDocument(
  input: UploadEvidenceInput,
): Promise<EvidenceDocument> {
  const validation = validateEvidenceFile(input.file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const supabase = requireSupabaseClient()
  const docId = crypto.randomUUID()
  const safeName = sanitizeFileName(input.file.name)
  const storagePath = `${input.organizationId}/${docId}/${safeName}`

  const { error: uploadError } = await supabase.storage
    .from(EVIDENCE_BUCKET_NAME)
    .upload(storagePath, input.file, {
      contentType: validation.resolvedMimeType,
      upsert: false,
    })

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`)
  }

  const { data, error: insertError } = await supabase
    .from('evidence_documents')
    .insert({
      id: docId,
      organization_id: input.organizationId,
      uploaded_by: input.userId,
      title: input.title.trim(),
      file_name: safeName,
      storage_path: storagePath,
      mime_type: validation.resolvedMimeType,
      file_size_bytes: input.file.size,
      status: 'uploaded',
    })
    .select('*')
    .single()

  if (insertError) {
    // Clean up orphaned object if metadata insertion fails
    await supabase.storage.from(EVIDENCE_BUCKET_NAME).remove([storagePath])
    throw new Error(`Failed to save document metadata: ${insertError.message}`)
  }

  await recordAuditEvent({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: 'evidence.uploaded',
    entityType: 'evidence_document',
    entityId: data.id,
    metadata: {
      file_name: safeName,
      mime_type: validation.resolvedMimeType,
      file_size_bytes: input.file.size,
    },
  })

  return data
}

/** Generate a short-lived signed URL for an authorized organization member. */
export async function getEvidenceSignedUrl(
  storagePath: string,
  expiresInSeconds = 60,
): Promise<string> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.storage
    .from(EVIDENCE_BUCKET_NAME)
    .createSignedUrl(storagePath, expiresInSeconds)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Unable to generate download URL.')
  }

  return data.signedUrl
}

/** Delete an evidence document from private Storage and database metadata. */
export async function deleteEvidenceDocument(
  doc: EvidenceDocument,
  actorUserId: string,
): Promise<void> {
  const supabase = requireSupabaseClient()

  const { error: storageError } = await supabase.storage
    .from(EVIDENCE_BUCKET_NAME)
    .remove([doc.storage_path])

  if (storageError) {
    throw new Error(`Storage deletion failed: ${storageError.message}`)
  }

  const { error: dbError } = await supabase
    .from('evidence_documents')
    .delete()
    .eq('id', doc.id)
    .eq('organization_id', doc.organization_id)

  if (dbError) {
    throw new Error(`Database deletion failed: ${dbError.message}`)
  }

  await recordAuditEvent({
    organizationId: doc.organization_id,
    actorUserId,
    action: 'evidence.deleted',
    entityType: 'evidence_document',
    entityId: doc.id,
    metadata: {
      file_name: doc.file_name,
    },
  })
}
