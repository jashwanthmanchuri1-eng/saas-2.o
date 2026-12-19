import {
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { useTheme } from '../../hooks/useTheme'
import { cn } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/evidence', label: 'Evidence Library', icon: FileText },
  { to: '/questionnaires', label: 'Questionnaires', icon: ClipboardCheck },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/settings', label: 'Settings & Billing', icon: Settings },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
]

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Overview',
  evidence: 'Evidence Library',
  questionnaires: 'Questionnaires',
  organizations: 'Organizations',
  settings: 'Settings & Billing',
  help: 'Help & Support',
}

const SIDEBAR_COLLAPSED_KEY = 'proofdesk_sidebar_collapsed'

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()
  const {
    organizations,
    activeOrganization,
    activeRole,
    setActiveOrganizationId,
  } = useOrganization()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  })

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next))
      return next
    })
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  const pathSegments = location.pathname.split('/').filter(Boolean)
  const primarySegment = pathSegments[0] ?? 'dashboard'
  const breadcrumbLabel = ROUTE_LABELS[primarySegment] ?? 'Workspace'
  const isDetailRoute = pathSegments.length > 1

  const renderSidebar = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      {/* Brand */}
      <div
        className={cn(
          'flex h-14 items-center border-b border-slate-800/80 px-4',
          isCompact ? 'justify-center px-2' : 'justify-between',
        )}
      >
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/15 text-sky-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          {!isCompact && (
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-white">
                ProofDesk
              </span>
              <span className="block text-[10px] text-slate-400">by Khronax</span>
            </div>
          )}
        </Link>
        {!isCompact && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Active Organization Switcher */}
      {!isCompact && (
        <div className="border-b border-slate-800/80 p-3">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Workspace
            </span>
            {activeRole && (
              <Badge
                tone={activeRole === 'owner' ? 'info' : 'neutral'}
                className="border-slate-700 bg-navy-800 text-[10px] text-slate-200"
              >
                {activeRole}
              </Badge>
            )}
          </div>
          {organizations.length > 0 ? (
            <select
              aria-label="Active organization"
              value={activeOrganization?.id ?? ''}
              onChange={(event) => setActiveOrganizationId(event.target.value)}
              className="w-full rounded-lg border border-slate-700/90 bg-navy-800 px-2.5 py-2 text-xs font-medium text-white focus:border-sky-500 focus:outline-none"
            >
              {organizations.map((item) => (
                <option key={item.organization.id} value={item.organization.id}>
                  {item.organization.name}
                </option>
              ))}
            </select>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                navigate('/organizations')
              }}
              className="w-full cursor-pointer rounded-lg border border-dashed border-slate-700 bg-navy-800/60 px-2.5 py-2 text-left text-xs text-slate-300 hover:border-slate-500 hover:text-white"
            >
              + Create an organization
            </button>
          )}
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={isCompact ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-lg text-xs font-medium transition-colors',
                  isCompact
                    ? 'justify-center px-2 py-2.5'
                    : 'gap-2.5 px-3 py-2',
                  isActive
                    ? 'border border-slate-700/70 bg-navy-800 text-white shadow-xs'
                    : 'text-slate-400 hover:bg-navy-800/60 hover:text-slate-100',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCompact && <span>{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-slate-800/80 p-3">
        {!isCompact && (
          <div className="mb-2.5 rounded-lg bg-navy-800/70 px-3 py-2">
            <p className="truncate text-xs font-medium text-white">
              {(user?.user_metadata?.full_name as string | undefined) ||
                'Account'}
            </p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            loading={signingOut}
            onClick={handleSignOut}
            title={isCompact ? 'Sign out' : undefined}
            className={cn(
              'text-slate-300 hover:bg-navy-800 hover:text-white',
              isCompact ? 'w-full justify-center px-2' : 'flex-1 justify-start',
            )}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>Sign out</span>}
          </Button>
          {!isCompact && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="hidden rounded-lg p-2 text-slate-400 hover:bg-navy-800 hover:text-white lg:inline-flex"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {isCompact && (
          <button
            type="button"
            onClick={toggleCollapsed}
            className="mt-1.5 hidden w-full items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-navy-800 hover:text-white lg:flex"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-navy-950 dark:text-slate-100 lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden transition-all duration-200 lg:block lg:shrink-0 lg:border-r lg:border-slate-200 dark:lg:border-slate-800',
          collapsed ? 'lg:w-[68px]' : 'lg:w-64',
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebar(collapsed)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[80vw] shadow-xl">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar with Breadcrumbs, Theme Switcher, and Notifications */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-navy-900/95 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-navy-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
            >
              <span className="hidden truncate font-medium text-slate-700 dark:text-slate-300 sm:inline">
                {activeOrganization?.name ?? 'ProofDesk'}
              </span>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
              <Link
                to={`/${primarySegment}`}
                className={cn(
                  'truncate font-medium hover:text-slate-900 dark:hover:text-white',
                  !isDetailRoute && 'text-slate-900 dark:text-white',
                )}
              >
                {breadcrumbLabel}
              </Link>
              {isDetailRoute && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-medium text-slate-900 dark:text-white">
                    Detail
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="relative flex items-center gap-2">
            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              title={
                theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications popover */}
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Workspace notifications"
              title="Notifications"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white"
            >
              <Bell className="h-4 w-4" />
            </button>

            {notificationsOpen && (
              <div className="absolute top-10 right-0 z-30 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-navy-800">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Workspace updates
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-3 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-navy-900">
                    <p className="font-medium text-slate-800 dark:text-slate-100">
                      One-time plans live
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Starter (₹999) and Pro (₹2,999) are available as one-time purchases in Settings.
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-navy-900">
                    <p className="font-medium text-slate-800 dark:text-slate-100">
                      No unread alerts
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Your organization events appear in the Overview audit trail.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
