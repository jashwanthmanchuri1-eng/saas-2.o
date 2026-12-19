import { ErrorBoundary } from './components/shared/ErrorBoundary'
import { AuthProvider } from './hooks/AuthProvider'
import { OrganizationProvider } from './hooks/OrganizationProvider'
import { ThemeProvider } from './hooks/ThemeProvider'
import { ToastProvider } from './hooks/ToastProvider'
import { AppRouter } from './routes/AppRouter'

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <OrganizationProvider>
              <AppRouter />
            </OrganizationProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
