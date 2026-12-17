import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { LoadingScreen } from '../components/shared/LoadingScreen'
import { NotConfiguredState } from '../components/shared/NotConfiguredState'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute() {
  const { session, loading, isConfigured } = useAuth()
  const location = useLocation()

  if (!isConfigured) {
    return <NotConfiguredState />
  }

  if (loading) {
    return <LoadingScreen label="Verifying session..." />
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
