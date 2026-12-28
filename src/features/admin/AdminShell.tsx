import { QueryErrorResetBoundary } from '@tanstack/react-query'
import {
  Boxes,
  ChartColumn,
  History,
  Star,
  Users,
  Database,
  ReceiptText,
  TicketPercent,
  ExternalLink,
  Globe,
  House,
  Languages,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Tags,
} from 'lucide-react'
import { Component, Suspense, type ReactNode } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { STORE_URL } from '@/lib/env'
import { logOut } from '@/lib/firebase'
import { useSession } from '@/lib/session'
import { useSaveStatus } from './store'

const LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/sales', label: 'Sales', icon: ChartColumn },
  { to: '/admin/orders', label: 'Orders', icon: ReceiptText },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/home', label: 'Home page', icon: House },
  { to: '/admin/countries', label: 'Countries', icon: Globe },
  { to: '/admin/translations', label: 'Translations', icon: Languages },
  { to: '/admin/activity', label: 'Activity', icon: History },
  { to: '/admin/data', label: 'Data', icon: Database },
]

const STATUS = {
  idle: '',
  pending: 'Saving…',
  success: 'Saved',
  error: 'Not saved. Check your connection and try again. Very large images can also cause this.',
}

/** Catches a store that could not be loaded, and offers another try. */
class LoadBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Notice
        title="This page did not load"
        action={
          <Button
            onClick={() => {
              this.props.onRetry()
              this.setState({ failed: false })
            }}
          >
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </Notice>
    )
  }
}

export function AdminShell() {
  const status = useSaveStatus()
  const name = useSession()?.user.name

  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-20 rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="bg-ink text-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:p-4">
        <Link
          to="/admin"
          className="flex items-center gap-2 px-4 pt-4 text-xl font-bold outline-white lg:px-3 lg:pt-2"
        >
          <ShoppingBag className="size-6" aria-hidden />
          Store admin
        </Link>
        <nav aria-label="Admin" className="overflow-x-auto [scrollbar-width:none]">
          <ul className="flex gap-1 p-3 lg:mt-4 lg:flex-col lg:gap-0.5 lg:p-0">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <li key={to} className="shrink-0">
                <NavLink
                  to={to}
                  end={to === '/admin'}
                  className={({ isActive }) =>
                    `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold lg:h-10 -outline-offset-2 outline-white transition-colors ${
                      isActive ? 'bg-brand' : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="size-4.5" aria-hidden />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <div className="min-w-0">
        <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-4 border-b border-line bg-white px-4 py-2 text-sm sm:px-8">
          <p role="status" className="text-muted">
            {status && STATUS[status]}
          </p>
          <div className="flex shrink-0 items-center gap-5 font-bold">
            {/* A new tab, because the store has its own login. */}
            {STORE_URL && (
              <a
                href={STORE_URL}
                target="_blank"
                className="flex items-center gap-2 text-brand hover:underline"
              >
                View store
                <ExternalLink className="size-4" aria-hidden />
              </a>
            )}
            <span className="hidden max-w-40 truncate text-muted sm:inline">{name}</span>
            <button
              type="button"
              onClick={() => void logOut()}
              className="flex h-10 items-center gap-2 text-muted hover:text-ink"
            >
              <LogOut className="size-4" aria-hidden />
              Log out
            </button>
          </div>
        </div>
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 outline-none sm:p-8">
          <QueryErrorResetBoundary>
            {({ reset }) => (
              <LoadBoundary onRetry={reset}>
                <Suspense
                  fallback={
                    <div role="status" aria-label="Loading">
                      <Skeleton className="h-96" />
                    </div>
                  }
                >
                  <Outlet />
                </Suspense>
              </LoadBoundary>
            )}
          </QueryErrorResetBoundary>
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
