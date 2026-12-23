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
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { cn } from '../../lib/utils'
import {
  getBillingStatus,
  type BillingPlanId,
} from '../../services/billingService'
import { AnimatedBackdrop } from '../shared/AnimatedBackdrop'
import { BrandLogo } from '../shared/BrandLogo'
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
const DISMISSED_NOTIFICATIONS_KEY = 'proofdesk_dismissed_notifications'

interface WorkspaceNotification {
  id: string
  title: string
  description: string
}

const DEFAULT_NOTIFICATIONS: WorkspaceNotification[] = [
  {
    id: 'intro-pricing',
    title: '₹99 intro subscription live',
    description:
      'Start for ₹99 for 30 days, then ₹999/mo (Starter) or ₹2,999/mo (Pro) autopay in Settings.',
  },
  {
    id: 'server-ai',
    title: 'Server AI drafting active',
    description:
      'Draft answers grounded in your organization evidence inside any questionnaire.',
  },
]

function loadDismissedNotificationIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(DISMISSED_NOTIFICATIONS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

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
  const [planBadge, setPlanBadge] = useState<{
    plan: BillingPlanId
    status: string
  } | null>(null)
  const [dismissedIds, setDismissedIds] = useState<string[]>(
    loadDismissedNotificationIds,
  )
  const notificationsRef = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  })

  useEffect(() => {
    const orgId = activeOrganization?.id
    if (!orgId) {
      return
    }
    let cancelled = false
    getBillingStatus(orgId)
      .then((res) => {
        if (!cancelled) {
          const normalized =
            res.effectivePlan === 'starter' ? 'pro' : res.effectivePlan
          setPlanBadge({
            plan: normalized,
            status: res.subscription?.status ?? 'active',
          })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPlanBadge({ plan: 'free', status: 'active' })
        }
      })
    return () => {
      cancelled = true
    }
  }, [activeOrganization?.id])

  useEffect(() => {
    if (!notificationsOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationsOpen])

  const visibleNotifications = DEFAULT_NOTIFICATIONS.filter(
    (item) => !dismissedIds.includes(item.id),
  )

  const persistDismissed = (next: string[]) => {
    setDismissedIds(next)
    window.localStorage.setItem(
      DISMISSED_NOTIFICATIONS_KEY,
      JSON.stringify(next),
    )
  }

  const handleDismissNotification = (id: string) => {
    if (!dismissedIds.includes(id)) {
      persistDismissed([...dismissedIds, id])
    }
  }

  const handleClearAllNotifications = () => {
    persistDismissed(DEFAULT_NOTIFICATIONS.map((item) => item.id))
  }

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
          <BrandLogo
            variant={isCompact ? 'icon' : 'wordmark'}
            size="sm"
            animate="nav"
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

          <div ref={notificationsRef} className="relative flex items-center gap-2">
            {planBadge && (
              <Link
                to="/settings"
                title="View subscription plan & AI usage"
                className="hidden sm:inline-flex"
              >
                <Badge
                  tone={
                    planBadge.plan === 'business'
                      ? 'success'
                      : planBadge.plan === 'pro'
                        ? 'info'
                        : 'neutral'
                  }
                >
                  {planBadge.plan.toUpperCase()} PLAN
                </Badge>
              </Link>
            )}
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Workspace notifications"
              aria-expanded={notificationsOpen}
              title="Notifications"
              className="button relative !min-h-10 !min-w-10 !p-0 inline-flex items-center justify-center"
            >
              <Bell className="h-4 w-4" />
              {visibleNotifications.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 h-2 w-2 rounded-full bg-neu-accent"
                />
              )}
            </button>

            {notificationsOpen && (
              <div
                role="dialog"
                aria-label="Workspace notifications"
                className="card absolute top-13 right-0 z-30 w-80 max-w-[calc(100vw-2rem)] !p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neu-heading">
                    Workspace updates
                  </p>
                  <div className="flex items-center gap-3">
                    {visibleNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearAllNotifications}
                        className="font-mono text-[10px] font-semibold uppercase text-neu-accent hover:underline"
                      >
                        Clear all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="font-mono text-[10px] uppercase text-neu-text hover:text-neu-heading"
                      aria-label="Close notifications"
                    >
                      Close
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-2.5 text-xs">
                  {visibleNotifications.length > 0 ? (
                    visibleNotifications.map((item) => (
                      <div
                        key={item.id}
                        className="inset flex items-start justify-between gap-2 !p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-neu-heading">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-neu-text">
                            {item.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDismissNotification(item.id)}
                          className="rounded-full p-1 text-neu-text hover:text-neu-heading"
                          aria-label={`Dismiss ${item.title}`}
                          title="Clear notification"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="inset !p-3 text-center">
                      <p className="font-semibold text-neu-heading">
                        No unread notifications
                      </p>
                      <p className="mt-0.5 text-[11px] text-neu-text">
                        You&apos;re all caught up. Recent activity appears in your Overview audit trail.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="neu-page-enter mx-auto w-full max-w-7xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
