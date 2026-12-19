import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { LoadingScreen } from '../components/shared/LoadingScreen'
import { buttonVariants } from '../components/ui/buttonVariants'
import { useAuth } from '../hooks/useAuth'
import { ProtectedRoute } from './ProtectedRoute'

const LandingPage = lazy(() =>
  import('../features/marketing/LandingPage').then((m) => ({
    default: m.LandingPage,
  })),
)
const TermsPage = lazy(() =>
  import('../features/marketing/TermsPage').then((m) => ({
    default: m.TermsPage,
  })),
)
const PrivacyPage = lazy(() =>
  import('../features/marketing/PrivacyPage').then((m) => ({
    default: m.PrivacyPage,
  })),
)
const RefundsPage = lazy(() =>
  import('../features/marketing/RefundsPage').then((m) => ({
    default: m.RefundsPage,
  })),
)
const LoginPage = lazy(() =>
  import('../features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const SignupPage = lazy(() =>
  import('../features/auth/SignupPage').then((m) => ({
    default: m.SignupPage,
  })),
)
const ForgotPasswordPage = lazy(() =>
  import('../features/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
)
const ResetPasswordPage = lazy(() =>
  import('../features/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
)
const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
)
const EvidenceLibraryPage = lazy(() =>
  import('../features/evidence/EvidenceLibraryPage').then((m) => ({
    default: m.EvidenceLibraryPage,
  })),
)
const OrganizationsPage = lazy(() =>
  import('../features/organizations/OrganizationsPage').then((m) => ({
    default: m.OrganizationsPage,
  })),
)
const QuestionnairesPage = lazy(() =>
  import('../features/questionnaires/QuestionnairesPage').then((m) => ({
    default: m.QuestionnairesPage,
  })),
)
const QuestionnaireDetailPage = lazy(() =>
  import('../features/questionnaires/QuestionnaireDetailPage').then((m) => ({
    default: m.QuestionnaireDetailPage,
  })),
)
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
)
const HelpPage = lazy(() =>
  import('../features/help/HelpPage').then((m) => ({
    default: m.HelpPage,
  })),
)

function PublicAuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  if (!loading && session) {
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}

function NotFoundPage() {
  const { session } = useAuth()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        404
      </p>
      <h1 className="mt-1 text-xl font-semibold text-slate-900">
        Page not found
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        The requested route does not exist in ProofDesk.
      </p>
      <Link
        to={session ? '/dashboard' : '/'}
        className={buttonVariants({ size: 'sm', className: 'mt-5' })}
      >
        {session ? 'Return to dashboard' : 'Return to home'}
      </Link>
    </div>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen label="Loading page..." />}>
        <Routes>
          <Route
            path="/"
            element={
              <PublicAuthGate>
                <LandingPage />
              </PublicAuthGate>
            }
          />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/refunds" element={<RefundsPage />} />

          <Route
            path="/login"
            element={
              <PublicAuthGate>
                <LoginPage />
              </PublicAuthGate>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicAuthGate>
                <SignupPage />
              </PublicAuthGate>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicAuthGate>
                <ForgotPasswordPage />
              </PublicAuthGate>
            }
          />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/evidence" element={<EvidenceLibraryPage />} />
            <Route path="/questionnaires" element={<QuestionnairesPage />} />
            <Route
              path="/questionnaires/:questionnaireId"
              element={<QuestionnaireDetailPage />}
            />
            <Route path="/organizations" element={<OrganizationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
