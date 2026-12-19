import { Moon, Shield, Sun, UserCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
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
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { useTheme } from '../../hooks/useTheme'
import { updateOrganizationName } from '../../services/organizationService'
import type { Organization, OrganizationRole } from '../../types/domain'
import { BillingCard } from './BillingCard'

function OrganizationProfileForm({
  organization,
  activeRole,
  isOwner,
  userId,
  onSaved,
}: {
  organization: Organization
  activeRole: OrganizationRole | null
  isOwner: boolean
  userId: string
  onSaved: () => Promise<void>
}) {
  const [orgName, setOrgName] = useState(organization.name)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSaveOrg = async (event: FormEvent) => {
    event.preventDefault()
    if (!isOwner) return

    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      await updateOrganizationName(organization.id, userId, orgName)
      await onSaved()
      setSuccess('Organization settings updated.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update organization.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSaveOrg} className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      <div>
        <Label htmlFor="settings-org-name">Organization name</Label>
        <Input
          id="settings-org-name"
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          disabled={!isOwner}
          className="mt-1.5"
        />
      </div>

      <div>
        <Label>Workspace slug</Label>
        <Input
          value={organization.slug}
          disabled
          className="mt-1.5 font-mono text-xs"
        />
      </div>

      {!isOwner && (
        <Alert tone="info">
          Your role in this workspace is <strong>{activeRole}</strong>. Contact an owner to modify organization settings.
        </Alert>
      )}

      {isOwner && (
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      )}
    </form>
  )
}

export function SettingsPage() {
  const { user } = useAuth()
  const { theme, setTheme } = useTheme()
  const { activeOrganization, activeRole, isOwner, refreshOrganizations } =
    useOrganization()

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage workspace configuration, role permissions, and security controls."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Organization Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Organization profile</CardTitle>
            <CardDescription>
              Only organization owners can update workspace settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!activeOrganization || !user ? (
              <p className="text-xs text-slate-500">
                No active organization selected.
              </p>
            ) : (
              <OrganizationProfileForm
                key={activeOrganization.id}
                organization={activeOrganization}
                activeRole={activeRole}
                isOwner={isOwner}
                userId={user.id}
                onSaved={refreshOrganizations}
              />
            )}
          </CardContent>
        </Card>

        {/* Security & AI Architecture Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-500" />
              <CardTitle>Security & AI controls</CardTitle>
            </div>
            <CardDescription>
              Active isolation and human-in-the-loop review boundaries.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600">
            <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <span>Tenant Row Level Security</span>
              <Badge tone="success">Enforced in PostgreSQL</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <span>Evidence storage bucket</span>
              <Badge tone="info">Private (signed URLs)</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <span>AI drafting boundary</span>
              <Badge tone="neutral">Server-side only</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <span className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                <span>Authenticated user</span>
              </span>
              <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {user?.email}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-navy-800">
              <span>Appearance theme</span>
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-navy-900">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                    theme === 'light'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Sun className="h-3 w-3" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                    theme === 'dark'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Moon className="h-3 w-3" />
                  <span>Dark</span>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Billing & Razorpay Subscription */}
        <BillingCard
          organization={activeOrganization}
          userEmail={user?.email ?? undefined}
        />
      </div>
    </div>
  )
}
