import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ACTIVE_ORG_STORAGE_KEY } from '../lib/constants'
import { listUserOrganizations } from '../services/organizationService'
import type { OrganizationWithRole } from '../types/domain'
import {
  OrganizationContext,
  type OrganizationContextValue,
} from './organizationContext'
import { useAuth } from './useAuth'

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured } = useAuth()
  const [organizations, setOrganizations] = useState<OrganizationWithRole[]>([])
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const applyFetchedOrganizations = useCallback(
    (list: OrganizationWithRole[], userId: string) => {
      setOrganizations(list)
      setLoadedUserId(userId)
      setError(null)
      setSelectedOrgId((prev) => {
        const isStillMember =
          prev && list.some((item) => item.organization.id === prev)
        const nextId = isStillMember
          ? prev
          : (list[0]?.organization.id ?? null)
        try {
          if (nextId) {
            window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, nextId)
          } else {
            window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY)
          }
        } catch {
          // Ignore storage quota / privacy mode errors
        }
        return nextId
      })
    },
    [],
  )

  const refreshOrganizations = useCallback(async () => {
    if (!user || !isConfigured) {
      setOrganizations([])
      setError(null)
      setLoadedUserId(null)
      return
    }

    try {
      const list = await listUserOrganizations(user.id)
      applyFetchedOrganizations(list, user.id)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load organizations.',
      )
      setOrganizations([])
      setLoadedUserId(user.id)
    }
  }, [user, isConfigured, applyFetchedOrganizations])

  useEffect(() => {
    if (!user || !isConfigured) {
      return
    }

    let cancelled = false
    listUserOrganizations(user.id)
      .then((list) => {
        if (!cancelled) {
          applyFetchedOrganizations(list, user.id)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load organizations.',
          )
          setOrganizations([])
          setLoadedUserId(user.id)
        }
      })

    return () => {
      cancelled = true
    }
  }, [user, isConfigured, applyFetchedOrganizations])

  const setActiveOrganizationId = useCallback(
    (organizationId: string) => {
      const match = organizations.find(
        (item) => item.organization.id === organizationId,
      )
      if (!match) return

      setSelectedOrgId(organizationId)
      try {
        window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, organizationId)
      } catch {
        // Ignore storage errors
      }
    },
    [organizations],
  )

  const activeOrganizations = useMemo(
    () => (user && isConfigured ? organizations : []),
    [user, isConfigured, organizations],
  )
  const loading = Boolean(user && isConfigured && loadedUserId !== user.id)

  const activeEntry = useMemo(
    () =>
      activeOrganizations.find(
        (item) => item.organization.id === selectedOrgId,
      ) ??
      activeOrganizations[0] ??
      null,
    [activeOrganizations, selectedOrgId],
  )

  const value = useMemo<OrganizationContextValue>(
    () => ({
      organizations: activeOrganizations,
      activeOrganization: activeEntry?.organization ?? null,
      activeRole: activeEntry?.role ?? null,
      isOwner: activeEntry?.role === 'owner',
      loading,
      error: user && isConfigured ? error : null,
      setActiveOrganizationId,
      refreshOrganizations,
    }),
    [
      activeOrganizations,
      activeEntry,
      loading,
      user,
      isConfigured,
      error,
      setActiveOrganizationId,
      refreshOrganizations,
    ],
  )

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}
