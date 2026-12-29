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
  FileText,
  Globe,
  House,
  Languages,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Package,
  Palette,
  ShoppingBag,
  Tags,
} from 'lucide-react'
import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { Toaster } from '@/components/ui/Toaster'
import { STORE_URL } from '@/lib/env'
import { logOut } from '@/lib/firebase'
import { explainProblem } from '@/lib/problem'
import { scrollKey } from '@/lib/scroll'
import { useSession } from '@/lib/session'
import { useIsSaving } from './store'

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
  { to: '/admin/branding', label: 'Branding', icon: Palette },
  { to: '/admin/pages', label: 'Pages', icon: FileText },
  { to: '/admin/countries', label: 'Countries', icon: Globe },
  { to: '/admin/translations', label: 'Translations', icon: Languages },
  { to: '/admin/activity', label: 'Activity', icon: History },
  { to: '/admin/data', label: 'Data', icon: Database },
]

/** Catches a store that could not be loaded, and offers another try. */
class LoadBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { error: unknown }
> {
  state = { error: undefined }
  static getDerivedStateFromError = (error: unknown) => ({ error: error ?? new Error() })

  render() {
    if (!this.state.error) return this.props.children
    return (
      <Notice
        title="This page did not load"
        action={
          <Button
            onClick={() => {
              this.props.onRetry()
              this.setState({ error: undefined })
            }}
          >
            Try again
          </Button>
        }
      >
        {explainProblem(this.state.error).text}
      </Notice>
    )
  }
}

export function AdminShell() {
  const saving = useIsSaving()
  const name = useSession()?.user.name ?? ''
  const { pathname } = useLocation()
  const nav = useRef<HTMLElement>(null)

  // On a phone the current page may be far along the row.
  useEffect(() => {
    const row = nav.current
    const current = row?.querySelector<HTMLElement>('[aria-current]')
    if (!row || !current) return
    const offset = current.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollLeft += offset - (row.clientWidth - current.clientWidth) / 2
  }, [pathname])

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
        <nav
          ref={nav}
          aria-label="Admin"
          className="overflow-x-auto [scrollbar-width:none] max-lg:mask-r-from-92%"
        >
          <ul className="flex w-max gap-1 py-3 pr-9 pl-1 lg:mt-4 lg:w-auto lg:flex-col lg:gap-0.5 lg:p-0">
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
          {/* The outcome is announced as a message; see Toaster. */}
          <p className="flex items-center gap-2 text-muted">
            {saving && (
              <>
                <LoaderCircle className="size-4 animate-spin text-brand" aria-hidden />
                Saving…
              </>
            )}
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
            <NavLink
              to="/admin/profile"
              aria-label={`Your profile, ${name}`}
              title="Your profile"
              className={({ isActive }) =>
                `flex h-10 items-center gap-2 hover:text-brand ${isActive ? 'text-brand' : 'text-muted'}`
              }
            >
              <Avatar name={name} className="size-8 text-sm" />
              <span className="hidden max-w-40 truncate sm:inline">{name}</span>
            </NavLink>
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
                    <Loading label="Loading">
                      <Skeleton className="mb-6 h-8 w-48 sm:h-9" />
                      <div className="space-y-6 rounded-2xl border border-line bg-white p-5 sm:p-6">
                        {[0, 1, 2, 3, 4, 5, 6].map((row) => (
                          <div key={row} className="flex items-center gap-4">
                            <Skeleton className="size-10 shrink-0" />
                            <Skeleton className="h-4 flex-1" />
                            <Skeleton className="h-4 w-20" />
                          </div>
                        ))}
                      </div>
                    </Loading>
                  }
                >
                  <Outlet />
                </Suspense>
              </LoadBoundary>
            )}
          </QueryErrorResetBoundary>
        </main>
      </div>
      <Toaster
        labels={{ region: 'Notifications', dismiss: 'Dismiss', retry: 'Try again' }}
      />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  )
}
