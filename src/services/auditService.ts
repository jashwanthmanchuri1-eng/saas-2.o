import { requireSupabaseClient } from '../lib/supabase'
import type { AuditLogEntry } from '../types/domain'

const BLOCKED_METADATA_KEYS = new Set([
  'raw_content',
  'document_text',
  'file_bytes',
  'secret',
  'api_key',
  'content',
])

type AuditMetadata = Record<string, string | number | boolean | null>

function sanitizeAuditMetadata(metadata?: AuditMetadata): AuditMetadata {
  if (!metadata) return {}
  const cleaned: AuditMetadata = {}
  for (const [key, value] of Object.entries(metadata)) {
    if (!BLOCKED_METADATA_KEYS.has(key.toLowerCase())) {
      cleaned[key] = value
    }
  }
  return cleaned
}

export interface RecordAuditEventInput {
  organizationId: string
  actorUserId: string
  action: string
  entityType: string
  entityId?: string | null
  metadata?: AuditMetadata
}

/** Record a non-sensitive audit log event for the active organization. */
export async function recordAuditEvent(
  input: RecordAuditEventInput,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('audit_logs').insert({
    organization_id: input.organizationId,
    actor_user_id: input.actorUserId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: sanitizeAuditMetadata(input.metadata),
  })

  if (error) {
    console.warn('Audit log write failed:', error.message)
  }
}

/** List recent audit log entries for an organization. */
export async function listAuditLogs(
  organizationId: string,
  limit = 25,
): Promise<AuditLogEntry[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(error.message)
  }

  return data ?? []
}
