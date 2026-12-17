import { createContext } from 'react'
import type {
  Organization,
  OrganizationRole,
  OrganizationWithRole,
} from '../types/domain'

export interface OrganizationContextValue {
  organizations: OrganizationWithRole[]
  activeOrganization: Organization | null
  activeRole: OrganizationRole | null
  isOwner: boolean
  loading: boolean
  error: string | null
  setActiveOrganizationId: (organizationId: string) => void
  refreshOrganizations: () => Promise<void>
}

export const OrganizationContext = createContext<
  OrganizationContextValue | undefined
>(undefined)
