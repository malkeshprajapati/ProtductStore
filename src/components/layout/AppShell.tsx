import { LogOut, ShoppingBag } from 'lucide-react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { CategoryNav } from '@/features/products/components/CategoryNav'
import { HeaderSearch } from '@/features/products/components/HeaderSearch'
import { setSession, useSession } from '@/lib/session'

export function AppShell() {
  const user = useSession()?.user

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-20 rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      {/* On small screens the logo row scrolls away, leaving search and categories. */}
      <header className="sticky -top-17 z-10 border-b border-line bg-white sm:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:flex-nowrap sm:gap-x-8 sm:px-6">
          <Link to="/" className="mr-auto flex items-center gap-2 text-2xl font-bold text-brand">
            <ShoppingBag className="size-7" aria-hidden />
            Store
          </Link>
          <div className="order-last flex w-full sm:order-none sm:max-w-2xl sm:flex-1">
            <HeaderSearch />
          </div>
          <div className="flex items-center gap-1 sm:ml-auto">
            <NavLink
              to="/profile"
              aria-label="My profile"
              className={({ isActive }) =>
                `flex h-11 items-center gap-2.5 rounded-full px-2 text-sm font-bold transition-colors hover:bg-surface sm:pr-4 ${
                  isActive ? 'bg-brand-soft text-brand' : ''
                }`
              }
            >
              <img src={user?.image} alt="" className="size-8 rounded-full bg-brand-soft" />
              <span className="hidden sm:inline">{user?.firstName}</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setSession(null)}
              className="flex h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <LogOut className="size-4.5" aria-hidden />
              <span className="sr-only lg:not-sr-only">Log out</span>
            </button>
          </div>
        </div>
        <CategoryNav />
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <Outlet />
      </main>
      <footer className="mt-16 bg-ink text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="flex items-center gap-2 text-xl font-bold">
              <ShoppingBag className="size-6" aria-hidden />
              Store
            </p>
            <p className="mt-2 text-sm text-white/70">Everything you love, in one store.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {[
              ['/', 'All products'],
              ['/?sort=rating#products', 'Top rated'],
              ['/#deals', 'Top deals'],
              ['/profile', 'My profile'],
            ].map(([to, label]) => (
              <Link
                key={label}
                to={to!}
                className="text-white/80 outline-white hover:text-white hover:underline"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  )
}
