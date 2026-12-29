import { useQuery } from '@tanstack/react-query'
import { Heart, LogOut, User } from 'lucide-react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Toaster } from '@/components/ui/Toaster'
import { CartLink } from '@/features/orders/components/CartLink'
import { homeQuery } from '@/features/products/api'
import { CategoryNav } from '@/features/products/components/CategoryNav'
import { HeaderSearch } from '@/features/products/components/HeaderSearch'
import { RegionSwitcher } from '@/features/region/RegionSwitcher'
import { regionsQuery, useDocumentLanguage, useRegion } from '@/features/region/useRegion'
import { Footer } from '@/features/site/Footer'
import { Logo } from '@/features/site/Logo'
import { lookOf } from '@/features/site/model'
import { useBranding, useSite } from '@/features/site/useSite'
import { logOut } from '@/lib/firebase'
import { scrollKey } from '@/lib/scroll'
import { useSession } from '@/lib/session'
import { headerRow } from './headerRow'
import { LoadingScreen } from './LoadingScreen'

export function AppShell() {
  const user = useSession()?.user
  const { pathname, search } = useLocation()
  const { key: region, t } = useRegion()
  const announcement = useQuery(homeQuery(region)).data?.announcement
  const { isPending } = useQuery(regionsQuery)
  const { site, isPending: isUnbranded } = useSite()
  const { header, footer } = lookOf(site)
  useDocumentLanguage()
  useBranding(site)

  // Wait for the store's countries and look, rather than show others first.
  if (isPending || isUnbranded) {
    return <LoadingScreen pathname={pathname} search={search} />
  }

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
      {/* On small screens the logo row scrolls away, leaving search, with space above it, and categories. */}
      <header
        className={`sticky -top-14 z-10 border-b border-line sm:top-0 ${
          header === 'coloured' ? 'on-colour' : 'bg-white'
        }`}
      >
        <div className={headerRow[header === 'centred' ? 'centred' : 'classic']}>
          {/* On a phone it gives way to the buttons rather than push them onto another row. */}
          <Link to="/" className="me-auto min-w-0 flex-1 text-brand sm:max-w-56 sm:flex-none">
            <Logo
              site={site}
              onDark={header === 'coloured'}
              className="w-fit max-w-full text-2xl"
            />
          </Link>
          <div className="on-white order-last flex w-full sm:order-none sm:max-w-2xl sm:flex-1">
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
                    `flex h-11 items-center gap-2.5 rounded-pill px-1.5 text-sm font-bold transition-colors hover:bg-surface sm:ps-2 sm:pe-4 ${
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
                  className="-me-2 flex h-11 items-center gap-2 rounded-pill px-2 text-sm sm:me-0 sm:px-3 font-bold text-muted transition-colors hover:bg-surface hover:text-ink"
                >
                  <LogOut className="size-4.5" aria-hidden />
                  <span className="sr-only lg:not-sr-only">{t('logOut')}</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                state={{ from: pathname + search }}
                className="ms-1 grid size-11 shrink-0 place-items-center rounded-pill bg-accent text-sm font-bold text-on-accent transition-colors hover:bg-brand-dark sm:w-auto sm:px-5"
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
      <Footer site={site} style={footer} />
      <Toaster
        labels={{ region: t('notifications'), dismiss: t('dismiss'), retry: t('tryAgain') }}
      />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  )
}
