import { LayoutGrid, LogOut, ShoppingBag } from 'lucide-react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { setSession, useSession } from '@/lib/session'

const navLink = ({ isActive }: { isActive: boolean }) =>
  `flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors ${
    isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'
  }`

export function AppShell() {
  const user = useSession()?.user

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-20 rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link to="/" className="mr-auto flex items-center gap-2 text-xl font-bold text-brand">
            <ShoppingBag className="size-6" aria-hidden />
            Store
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink to="/" end className={navLink} aria-label="Products">
              <LayoutGrid className="size-4" aria-hidden />
              <span className="hidden sm:inline">Products</span>
            </NavLink>
            <NavLink to="/profile" className={navLink} aria-label="My profile">
              <img src={user?.image} alt="" className="size-6 rounded-full bg-brand-soft" />
              <span className="hidden sm:inline">{user?.firstName}</span>
            </NavLink>
          </nav>
          <button
            type="button"
            onClick={() => setSession(null)}
            className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-bold text-muted transition-colors hover:text-ink"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">Log out</span>
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 outline-none sm:px-6">
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}
