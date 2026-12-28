import { useQuery } from '@tanstack/react-query'
import { Heart, LogOut, ShoppingBag, User } from 'lucide-react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { PageLoader } from '@/components/ui/PageLoader'
import { CartLink } from '@/features/orders/components/CartLink'
import { homeQuery } from '@/features/products/api'
import { CategoryNav } from '@/features/products/components/CategoryNav'
import { HeaderSearch } from '@/features/products/components/HeaderSearch'
import { RegionSwitcher } from '@/features/region/RegionSwitcher'
import { regionsQuery, useDocumentLanguage, useRegion } from '@/features/region/useRegion'
import { logOut } from '@/lib/firebase'
import { useSession } from '@/lib/session'

export function AppShell() {
  const user = useSession()?.user
  const { pathname, search } = useLocation()
  const { key: region, t } = useRegion()
  const announcement = useQuery(homeQuery(region)).data?.announcement
  const { isPending } = useQuery(regionsQuery)
  useDocumentLanguage()

  // Wait for the store's countries, rather than show one country's prices and then another's.
  if (isPending) return <PageLoader />

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-20 rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:start-2"
      >
        {t('skip')}
      </a>
      {announcement?.enabled && announcement.text && (
        <p className="bg-ink px-4 py-2.5 text-center text-sm text-white">{announcement.text}</p>
      )}
      {/* On small screens the logo row scrolls away, leaving search and categories. */}
      <header className="sticky -top-17 z-10 border-b border-line bg-white sm:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-3 px-4 py-3 sm:flex-nowrap sm:gap-x-8 sm:px-6">
          <Link to="/" className="me-auto flex items-center gap-2 text-2xl font-bold text-brand">
            <ShoppingBag className="size-7" aria-hidden />
            Store
          </Link>
          <div className="order-last flex w-full sm:order-none sm:max-w-2xl sm:flex-1">
            <HeaderSearch />
          </div>
          <div className="flex items-center gap-1 sm:ms-auto">
            <RegionSwitcher />
            <NavLink
              to="/wishlist"
              aria-label={t('wishlist')}
              className={({ isActive }) =>
                `hidden size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface sm:grid ${
                  isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'
                }`
              }
            >
              <Heart className="size-5" aria-hidden />
            </NavLink>
            <CartLink />
            {user ? (
              <>
                <NavLink
                  to="/profile"
                  aria-label={t('profile')}
                  className={({ isActive }) =>
                    `flex h-11 items-center gap-2.5 rounded-full px-2 text-sm font-bold transition-colors hover:bg-surface sm:pe-4 ${
                      isActive ? 'bg-brand-soft text-brand' : ''
                    }`
                  }
                >
                  <Avatar name={user.name} className="size-8" />
                  <span className="hidden max-w-32 truncate sm:inline">{user.name.split(' ')[0]}</span>
                </NavLink>
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className="flex h-11 items-center gap-2 rounded-full px-2 text-sm sm:px-3 font-bold text-muted transition-colors hover:bg-surface hover:text-ink"
                >
                  <LogOut className="size-4.5" aria-hidden />
                  <span className="sr-only lg:not-sr-only">{t('logOut')}</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                state={{ from: pathname + search }}
                className="ms-1 grid size-11 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark sm:w-auto sm:px-5"
              >
                {/* Some languages have no room for the words on a phone. */}
                <User className="size-5 sm:hidden" aria-hidden />
                <span className="sr-only sm:not-sr-only">{t('logIn')}</span>
              </Link>
            )}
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
            <p className="mt-2 text-sm text-white/70">{t('tagline')}</p>
          </div>
          <nav aria-label={t('footer')} className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {[
              ['/', t('allProducts')],
              ['/?sort=rating#products', t('topRated')],
              ['/#deals', t('topDeals')],
              ['/orders', t('orders')],
              ['/wishlist', t('wishlist')],
              ['/profile', t('profile')],
            ].map(([to, label]) => (
              <Link
                key={to}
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
