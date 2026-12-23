import { Moon, Shield, Sun, UserCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { BrandLogo } from '../../components/shared/BrandLogo'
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
              <p className="text-xs text-neu-text">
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-neu-accent" />
                <CardTitle>Security & AI controls</CardTitle>
              </div>
              <BrandLogo variant="wordmark" size="sm" animate="none" />
            </div>
            <CardDescription>
              Active isolation and human-in-the-loop review boundaries.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-neu-text">
            <div className="inset flex items-center justify-between !px-3.5 !py-2.5">
              <span className="font-medium text-neu-heading">Tenant Row Level Security</span>
              <Badge tone="success">Enforced in PostgreSQL</Badge>
            </div>
            <div className="inset flex items-center justify-between !px-3.5 !py-2.5">
              <span className="font-medium text-neu-heading">Evidence storage bucket</span>
              <Badge tone="info">Private (signed URLs)</Badge>
            </div>
            <div className="inset flex items-center justify-between !px-3.5 !py-2.5">
              <span className="font-medium text-neu-heading">AI drafting boundary</span>
              <Badge tone="neutral">Server-side only</Badge>
            </div>
            <div className="inset flex flex-wrap items-center justify-between gap-2 !px-3.5 !py-2.5">
              <span className="flex shrink-0 items-center gap-1.5 font-medium text-neu-heading">
                <UserCheck className="h-3.5 w-3.5 text-neu-accent" />
                <span>Authenticated user</span>
              </span>
              <span className="min-w-0 max-w-full truncate font-mono text-[11px] text-neu-heading">
                {user?.email}
              </span>
            </div>

            <div className="inset flex flex-wrap items-center justify-between gap-2 !px-3.5 !py-2.5">
              <span className="font-medium text-neu-heading">Appearance theme</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  aria-pressed={theme === 'light'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                    theme === 'light'
                      ? 'bg-neu-pink text-zinc-900 shadow-[inset_-3px_-3px_6px_var(--neu-light),inset_3px_3px_6px_var(--neu-dark)]'
                      : 'text-zinc-700 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  aria-pressed={theme === 'dark'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                    theme === 'dark'
                      ? 'bg-neu-base text-pink-300 shadow-[inset_-3px_-3px_6px_var(--neu-light),inset_3px_3px_6px_var(--neu-dark)]'
                      : 'text-zinc-700 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-white'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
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
          isOwner={isOwner}
        />
      </div>
    </div>
  )
}
