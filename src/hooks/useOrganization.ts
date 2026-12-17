import { useContext } from 'react'
import {
  OrganizationContext,
  type OrganizationContextValue,
} from './organizationContext'

export function useOrganization(): OrganizationContextValue {
  const ctx = useContext(OrganizationContext)
  if (!ctx) {
    throw new Error(
      'useOrganization must be used inside an OrganizationProvider.',
    )
  }
  return ctx
}
