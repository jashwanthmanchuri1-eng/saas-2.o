import {
  Building2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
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
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()
  const {
    organizations,
    activeOrganization,
    activeRole,
    setActiveOrganizationId,
  } = useOrganization()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const navigate = useNavigate()

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      {/* Brand */}
      <div className="flex h-14 items-center justify-between border-b border-slate-800/80 px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 border border-sky-400/20">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">
            ProofDesk
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Active Organization Switcher */}
      <div className="border-b border-slate-800/80 p-3">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Workspace
          </span>
          {activeRole && (
            <Badge
              tone={activeRole === 'owner' ? 'info' : 'neutral'}
              className="border-slate-700 bg-navy-800 text-slate-200 text-[10px]"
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
            className="w-full rounded-lg border border-dashed border-slate-700 bg-navy-800/60 px-2.5 py-2 text-left text-xs text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
          >
            + Create an organization
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-navy-800 text-white shadow-xs border border-slate-700/70'
                    : 'text-slate-400 hover:bg-navy-800/60 hover:text-slate-100',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-slate-800/80 p-3">
        <div className="mb-2.5 rounded-lg bg-navy-800/70 px-3 py-2">
          <p className="truncate text-xs font-medium text-white">
            {(user?.user_metadata?.full_name as string | undefined) || 'Account'}
          </p>
          <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          loading={signingOut}
          onClick={handleSignOut}
          className="w-full justify-start text-slate-300 hover:bg-navy-800 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-slate-200">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
          <span className="text-sm font-semibold text-slate-900">
            {activeOrganization?.name ?? 'ProofDesk'}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
