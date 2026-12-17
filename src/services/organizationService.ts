import { requireSupabaseClient } from '../lib/supabase'
import { slugifyOrganizationName } from '../lib/utils'
import type {
  Organization,
  OrganizationMember,
  OrganizationWithRole,
} from '../types/domain'
import { recordAuditEvent } from './auditService'

/** Fetch all organizations the currently authenticated user belongs to, along with their role. */
export async function listUserOrganizations(
  userId: string,
): Promise<OrganizationWithRole[]> {
  const supabase = requireSupabaseClient()

  const { data: memberships, error: memberError } = await supabase
    .from('organization_members')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (memberError) {
    throw new Error(memberError.message)
  }

  if (!memberships || memberships.length === 0) {
    return []
  }

  const orgIds = memberships.map((m) => m.organization_id)
  const { data: organizations, error: orgError } = await supabase
    .from('organizations')
    .select('*')
    .in('id', orgIds)
    .order('name', { ascending: true })

  if (orgError) {
    throw new Error(orgError.message)
  }

  const orgById = new Map((organizations ?? []).map((org) => [org.id, org]))

  return memberships.flatMap((membership) => {
    const organization = orgById.get(membership.organization_id)
    if (!organization) return []
    return [{ organization, role: membership.role }]
  })
}

/** Create a new organization atomically via the server-side RPC (assigns caller as owner). */
export async function createOrganization(
  name: string,
  customSlug?: string,
): Promise<Organization> {
  const supabase = requireSupabaseClient()
  const baseSlug = slugifyOrganizationName(customSlug || name)
  if (baseSlug.length < 2) {
    throw new Error('Organization name must produce a valid slug (at least 2 characters).')
  }

  const { data, error } = await supabase.rpc('create_organization', {
    org_name: name.trim(),
    org_slug: baseSlug,
  })

  if (error) {
    throw new Error(error.message)
  }

  if (!data) {
    throw new Error('Organization creation returned no record.')
  }

  return data
}

/** Update an organization's display name (enforced by RLS for owners only). */
export async function updateOrganizationName(
  organizationId: string,
  actorUserId: string,
  name: string,
): Promise<Organization> {
  const supabase = requireSupabaseClient()
  const trimmed = name.trim()

  const { data, error } = await supabase
    .from('organizations')
    .update({ name: trimmed })
    .eq('id', organizationId)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: 'organization.updated',
    entityType: 'organization',
    entityId: organizationId,
    metadata: { name: trimmed },
  })

  return data
}

/** List member records for an organization (scoped by RLS to members). */
export async function listOrganizationMembers(
  organizationId: string,
): Promise<OrganizationMember[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('organization_members')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return data ?? []
}
