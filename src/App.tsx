import { ErrorBoundary } from './components/shared/ErrorBoundary'
import { AuthProvider } from './hooks/AuthProvider'
import { OrganizationProvider } from './hooks/OrganizationProvider'
import { AppRouter } from './routes/AppRouter'

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <OrganizationProvider>
          <AppRouter />
        </OrganizationProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
