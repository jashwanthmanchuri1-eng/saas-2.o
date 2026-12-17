import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Check, Plus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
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
import { useOrganization } from '../../hooks/useOrganization'
import { formatDate, slugifyOrganizationName } from '../../lib/utils'
import {
  createOrganization,
  listOrganizationMembers,
} from '../../services/organizationService'
import type { OrganizationMember } from '../../types/domain'

const createOrgSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters.')
    .max(100, 'Organization name must be at most 100 characters.'),
  slug: z
    .string()
    .trim()
    .max(48, 'Slug must be at most 48 characters.')
    .optional(),
})

type CreateOrgFormValues = z.infer<typeof createOrgSchema>

export function OrganizationsPage() {
  const {
    organizations,
    activeOrganization,
    setActiveOrganizationId,
    refreshOrganizations,
    loading: orgLoading,
    error: orgError,
  } = useOrganization()

  const [membersState, setMembersState] = useState<{
    orgId: string | null
    members: OrganizationMember[]
    error: string | null
  }>({
    orgId: null,
    members: [],
    error: null,
  })

  const [createError, setCreateError] = useState<string | null>(null)
  const [createSuccess, setCreateSuccess] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrgFormValues>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: { name: '', slug: '' },
  })

  const watchedName = useWatch({ control, name: 'name' })
  const previewSlug = slugifyOrganizationName(watchedName || '')

  const activeOrgId = activeOrganization?.id ?? null

  useEffect(() => {
    if (!activeOrgId) return

    let cancelled = false
    listOrganizationMembers(activeOrgId)
      .then((data) => {
        if (!cancelled) {
          setMembersState({ orgId: activeOrgId, members: data, error: null })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMembersState({
            orgId: activeOrgId,
            members: [],
            error:
              err instanceof Error ? err.message : 'Failed to load members.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrgId])

  const membersLoading = Boolean(activeOrgId && membersState.orgId !== activeOrgId)
  const members =
    activeOrgId && membersState.orgId === activeOrgId ? membersState.members : []
  const membersError =
    activeOrgId && membersState.orgId === activeOrgId ? membersState.error : null

  const onCreateOrg = async (values: CreateOrgFormValues) => {
    setCreateError(null)
    setCreateSuccess(null)
    try {
      const created = await createOrganization(values.name, values.slug)
      await refreshOrganizations()
      setActiveOrganizationId(created.id)
      setCreateSuccess(`Workspace "${created.name}" created.`)
      reset()
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Failed to create organization.',
      )
    }
  }

  return (
    <div>
      <PageHeader
        title="Organizations"
        description="Manage multi-tenant workspaces, active organization context, and membership roles."
      />

      {orgError && (
        <Alert tone="error" className="mb-6">
          {orgError}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Organization list */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Your workspaces</CardTitle>
              <CardDescription>
                Data in Evidence Library and Questionnaires is strictly isolated per organization via RLS.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {orgLoading ? (
                <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
                  <Spinner />
                  <span>Loading organizations...</span>
                </div>
              ) : organizations.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="No organizations yet"
                  description="Create your first organization workspace on the right to start uploading security documents and answering questionnaires."
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {organizations.map(({ organization, role }) => {
                    const isActive = activeOrganization?.id === organization.id
                    return (
                      <li
                        key={organization.id}
                        className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {organization.name}
                            </p>
                            <Badge tone={role === 'owner' ? 'info' : 'neutral'}>
                              {role}
                            </Badge>
                            {isActive && <Badge tone="success">Active</Badge>}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Slug: <code className="font-mono">{organization.slug}</code> · Created {formatDate(organization.created_at)}
                          </p>
                        </div>

                        <Button
                          variant={isActive ? 'secondary' : 'primary'}
                          size="sm"
                          disabled={isActive}
                          onClick={() => setActiveOrganizationId(organization.id)}
                        >
                          {isActive ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <span>Switch workspace</span>
                          )}
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Active organization members */}
          {activeOrganization && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-500" />
                  <CardTitle>Members — {activeOrganization.name}</CardTitle>
                </div>
                <CardDescription>
                  Membership rows authorized for this tenant workspace.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {membersError && (
                  <Alert tone="error" className="mb-3">
                    {membersError}
                  </Alert>
                )}
                {membersLoading ? (
                  <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                    <Spinner />
                    <span>Loading members...</span>
                  </div>
                ) : members.length === 0 ? (
                  <p className="text-xs text-slate-500">No members found.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-500">
                          <th className="pb-2 font-medium">User ID</th>
                          <th className="pb-2 font-medium">Role</th>
                          <th className="pb-2 font-medium">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {members.map((member) => (
                          <tr key={member.id}>
                            <td className="py-2.5 font-mono text-[11px] text-slate-700">
                              {member.user_id}
                            </td>
                            <td className="py-2.5">
                              <Badge
                                tone={
                                  member.role === 'owner' ? 'info' : 'neutral'
                                }
                              >
                                {member.role}
                              </Badge>
                            </td>
                            <td className="py-2.5 text-slate-500">
                              {formatDate(member.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Create Organization Form */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Create organization</CardTitle>
              <CardDescription>
                You will be assigned as the organization owner automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit(onCreateOrg)}
                className="space-y-4"
                noValidate
              >
                {createError && <Alert tone="error">{createError}</Alert>}
                {createSuccess && <Alert tone="success">{createSuccess}</Alert>}

                <div>
                  <Label htmlFor="org-name">Organization name</Label>
                  <Input
                    id="org-name"
                    placeholder="Acme Cloud Inc."
                    hasError={Boolean(errors.name)}
                    className="mt-1.5"
                    {...register('name')}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="org-slug">Workspace slug (optional)</Label>
                  <Input
                    id="org-slug"
                    placeholder={previewSlug || 'acme-cloud'}
                    hasError={Boolean(errors.slug)}
                    className="mt-1.5 font-mono text-xs"
                    {...register('slug')}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Lowercase letters, numbers, and hyphens only.
                  </p>
                </div>

                <Button type="submit" loading={isSubmitting} className="w-full">
                  <Plus className="h-4 w-4" />
                  <span>Create organization</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
