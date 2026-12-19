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
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { cn } from '../../lib/utils'
import { AnimatedBackdrop } from '../shared/AnimatedBackdrop'
import { ProofDeskLogo } from '../shared/ProofDeskLogo'
import { ThemeToggle } from '../shared/ThemeToggle'
import { Badge } from '../ui/Badge'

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

  const renderSidebar = (isCompact: boolean, isMobileDrawer = false) => (
    <div className="flex h-full flex-col bg-neu-base/95 px-3 py-4 text-neu-text shadow-[6px_0_20px_var(--neu-dark)]">
      {/* Brand */}
      <div
        className={cn(
          'mb-4 flex h-12 items-center px-1',
          isCompact ? 'justify-center' : 'justify-between',
        )}
      >
        <Link
          to="/dashboard"
          className="transition-opacity hover:opacity-85"
          aria-label="ProofDesk overview"
        >
          <ProofDeskLogo
            showWordmark={!isCompact}
            showBrandTag={!isCompact}
            size="sm"
          />
        </Link>
        {!isCompact && isMobileDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="button !min-h-9 !min-w-9 !p-0 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Active Organization Switcher */}
      {!isCompact && (
        <div className="inset mb-4 !p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-neu-text">
              Workspace
            </span>
            {activeRole && (
              <Badge tone={activeRole === 'owner' ? 'info' : 'neutral'}>
                {activeRole}
              </Badge>
            )}
          </div>
          {organizations.length > 0 ? (
            <select
              aria-label="Active organization"
              value={activeOrganization?.id ?? ''}
              onChange={(event) => setActiveOrganizationId(event.target.value)}
              className="neu-input w-full px-2.5 py-2 text-xs font-medium text-neu-heading"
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
              className="button !min-h-9 w-full !rounded-xl !px-3 !text-xs"
            >
              + Create organization
            </button>
          )}
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 space-y-2 overflow-y-auto px-0.5 py-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={isCompact ? item.label : undefined}
              aria-label={isCompact ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-full text-xs font-semibold transition-all duration-150',
                  isCompact
                    ? 'mx-auto h-10 w-10 justify-center p-0'
                    : 'gap-2.5 px-3.5 py-2.5',
                  isActive
                    ? 'bg-neu-base text-neu-accent shadow-[inset_-4px_-4px_10px_var(--neu-light),inset_4px_4px_10px_var(--neu-dark)]'
                    : 'text-neu-text hover:text-neu-heading hover:shadow-[-4px_-4px_10px_var(--neu-light),4px_4px_10px_var(--neu-dark)]',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      {/* Account Footer */}
      <div className="mt-4 space-y-2.5 pt-2">
        {!isCompact && (
          <div className="inset !p-3">
            <p className="truncate text-xs font-semibold text-neu-heading">
              {(user?.user_metadata?.full_name as string | undefined) ||
                'Account'}
            </p>
            <p className="truncate font-mono text-[10px] text-neu-text">
              {user?.email}
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            aria-label="Sign out"
            title={isCompact ? 'Sign out' : undefined}
            className={cn(
              'button !min-h-10 !text-xs flex items-center justify-center gap-2',
              isCompact ? '!min-w-10 !p-0 mx-auto' : 'flex-1',
            )}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>}
          </button>
          {!isCompact && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="button hidden !min-h-10 !min-w-10 !p-0 lg:inline-flex items-center justify-center"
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
            className="button mx-auto hidden !min-h-10 !min-w-10 !p-0 lg:flex items-center justify-center"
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
    <div className="relative min-h-screen w-full overflow-x-clip bg-transparent text-neu-text lg:flex">
      <AnimatedBackdrop variant="dashboard" />

      {/* Desktop / Laptop sidebar */}
      <aside
        className={cn(
          'hidden transition-all duration-150 lg:block lg:shrink-0',
          collapsed ? 'lg:w-[76px]' : 'lg:w-56 xl:w-64',
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebar(collapsed)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-neu-heading/30 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw]">
            {renderSidebar(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-neu-base/80 px-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="button !min-h-10 !min-w-10 !px-3 !text-xs inline-flex items-center gap-1.5 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-neu-text"
            >
              <span className="hidden truncate sm:inline">
                {activeOrganization?.name ?? 'ProofDesk'}
              </span>
              <ChevronRight className="hidden h-3 w-3 shrink-0 sm:inline" />
              <Link
                to={`/${primarySegment}`}
                className={cn(
                  'truncate font-semibold hover:text-neu-heading',
                  !isDetailRoute && 'text-neu-heading',
                )}
              >
                {breadcrumbLabel}
              </Link>
              {isDetailRoute && (
                <>
                  <ChevronRight className="h-3 w-3 shrink-0" />
                  <span className="truncate font-semibold text-neu-heading">
                    Detail
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="relative flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Workspace notifications"
              title="Notifications"
              className="button !min-h-10 !min-w-10 !p-0 inline-flex items-center justify-center"
            >
              <Bell className="h-4 w-4" />
            </button>

            {notificationsOpen && (
              <div className="card absolute top-13 right-0 z-30 w-72 !p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-neu-heading">
                    Workspace updates
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="font-mono text-[10px] uppercase text-neu-text hover:text-neu-heading"
                    aria-label="Close notifications"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="inset !p-3">
                    <p className="font-semibold text-neu-heading">
                      ₹99 intro subscription live
                    </p>
                    <p className="mt-0.5 text-[11px] text-neu-text">
                      Start for ₹99 for 30 days, then ₹999/mo (Starter) or ₹2,999/mo (Pro) autopay in Settings.
                    </p>
                  </div>
                  <div className="inset !p-3">
                    <p className="font-semibold text-neu-heading">
                      No unread alerts
                    </p>
                    <p className="mt-0.5 text-[11px] text-neu-text">
                      Recent events appear in the Overview audit trail.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
