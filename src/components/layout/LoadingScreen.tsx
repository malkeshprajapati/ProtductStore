import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { PageLoader } from '@/components/ui/PageLoader'
import { Loading, Skeleton, SkeletonLine } from '@/components/ui/Skeleton'
import { AuthSkeleton } from '@/features/auth/AuthSkeleton'
import { useCart } from '@/features/orders/cart'
import {
  CartSkeleton,
  CheckoutSkeleton,
  OrderListSkeleton,
  OrderSkeleton,
} from '@/features/orders/components/OrderSkeletons'
import { CatalogSkeleton } from '@/features/products/components/CatalogSkeleton'
import { ProductGridSkeleton } from '@/features/products/components/ProductGrid'
import { ProductSkeleton } from '@/features/products/components/ProductSkeleton'
import { readFilters } from '@/features/products/filters'
import { ProfileSkeleton } from '@/features/profile/ProfileSkeleton'
import { useDocumentLanguage, useRegion } from '@/features/region/useRegion'
import { lastLook } from '@/features/site/lastLook'
import { shapeStyle } from '@/features/site/look'
import { useWishlist } from '@/features/wishlist/wishlist'
import { AREA } from '@/lib/env'
import { headerRow } from './headerRow'

const titled = (content: ReactNode) => (
  <>
    <SkeletonLine className="mb-6 h-9" width="w-48" />
    {content}
  </>
)

function PageSkeleton({ pathname, search }: { pathname: string; search: string }) {
  const items = useCart().lines.length
  const saved = useWishlist().length
  const [, page, id] = pathname.split('/')

  switch (page) {
    case '': {
      const { q, category } = readFilters(new URLSearchParams(search))
      return <CatalogSkeleton home={!q && !category} />
    }
    case 'list':
      return <ProductSkeleton />
    case 'cart':
      // An empty one has a message instead, which needs no loading.
      return items > 0 && titled(<CartSkeleton count={items} />)
    case 'wishlist':
      return titled(<ProductGridSkeleton count={Math.min(saved, 12)} />)
    case 'checkout':
      return titled(<CheckoutSkeleton />)
    case 'orders':
      return id ? <OrderSkeleton /> : titled(<OrderListSkeleton />)
    case 'profile':
      return <ProfileSkeleton />
    case 'pages':
      return (
        <div className="mx-auto max-w-3xl">
          <SkeletonLine className="mb-8 h-10" width="w-64" />
          {['w-full', 'w-full', 'w-3/4', 'w-full', 'w-1/2'].map((width, index) => (
            <SkeletonLine key={index} className="h-6.5" width={width} />
          ))}
        </div>
      )
    default:
      return null
  }
}

function StoreSkeleton(location: { pathname: string; search: string }) {
  const { t } = useRegion()
  const { header, shape } = lastLook.get()
  useDocumentLanguage()

  return (
    <Loading label={t('loading')}>
      {/^\/(login|register|reset-password)/.test(location.pathname) ? (
        <AuthSkeleton />
      ) : (
        <div className="min-h-dvh" style={shapeStyle(shape)}>
          <div className="border-b border-line">
            <div className={headerRow[header === 'centred' ? 'centred' : 'classic']}>
              <Skeleton className="my-1 me-auto h-9 w-32" />
              <Skeleton className="order-last h-11 w-full rounded-pill sm:order-none sm:max-w-2xl sm:flex-1" />
              <div className="flex items-center gap-3 sm:ms-auto">
                <Skeleton className="h-6 w-12 sm:w-24" />
                <Skeleton className="size-6 rounded-full" />
                <Skeleton className="size-11 rounded-pill sm:w-24" />
              </div>
            </div>
            <div className="border-t border-line">
              <div className="mx-auto flex h-11 max-w-7xl items-center gap-6 overflow-hidden px-4 sm:px-6">
                {['w-8', 'w-20', 'w-16', 'w-20', 'w-28', 'w-32', 'w-16', 'w-24', 'w-24', 'w-28', 'w-32', 'w-20', 'w-24'].map(
                  (width, index) => (
                    <Skeleton key={index} className={`h-3.5 shrink-0 ${width}`} />
                  ),
                )}
              </div>
            </div>
          </div>
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
            <PageSkeleton {...location} />
          </div>
        </div>
      )}
    </Loading>
  )
}

/**
 * The outline of the page at an address, while the app, the session or the catalogue loads. It is
 * grey because the store's own colours are not known yet.
 */
export function LoadingScreen({ pathname, search }: { pathname: string; search: string }) {
  return AREA === 'admin' ? (
    <PageLoader />
  ) : (
    <StoreSkeleton pathname={pathname} search={search} />
  )
}

/** The same, for the router. */
export function LoadingRoute() {
  const { pathname, search } = useLocation()
  return <LoadingScreen pathname={pathname} search={search} />
}
