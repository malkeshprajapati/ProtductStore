import { useQueries } from '@tanstack/react-query'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { productQuery } from '@/features/products/api'
import { ProductCard } from '@/features/products/components/ProductCard'
import { useRegion } from '@/features/region/useRegion'
import { ApiError } from '@/lib/api-client'
import { useWishlist } from './wishlist'

export function WishlistPage() {
  const { key: region, t } = useRegion()
  const ids = useWishlist()
  const results = useQueries({ queries: ids.map((id) => productQuery(String(id), region)) })

  // A product can be gone, or not sold in this country. It stays saved in case it comes back.
  const isGone = (error: Error | null) => error instanceof ApiError && error.status === 404
  const products = results.flatMap(({ data, error }) => (data && !isGone(error) ? data : []))
  const failed = results.filter(({ data, error }) => error && !data && !isGone(error))

  return (
    <>
      <title>{`${t('wishlist')} · Store`}</title>
      <h1 className="mb-6 text-3xl font-bold">{t('wishlist')}</h1>
      {results.some(({ isPending }) => isPending) ? (
        <div role="status" aria-label={t('loadingProducts')}>
          <Skeleton className="h-80" />
        </div>
      ) : failed.length > 0 ? (
        <Notice
          title={t('productsFailed')}
          action={
            <Button onClick={() => failed.forEach((result) => void result.refetch())}>
              {t('tryAgain')}
            </Button>
          }
        >
          {t('checkConnection')}
        </Notice>
      ) : products.length === 0 ? (
        <Notice title={t('wishlistEmpty')} action={<ButtonLink to="/">{t('browse')}</ButtonLink>}>
          {t('wishlistEmptyHelp')}
        </Notice>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
