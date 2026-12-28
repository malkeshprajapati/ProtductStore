import { useQueries } from '@tanstack/react-query'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Loading } from '@/components/ui/Skeleton'
import { productQuery } from '@/features/products/api'
import { ProductCard } from '@/features/products/components/ProductCard'
import { ProductGrid, ProductGridSkeleton } from '@/features/products/components/ProductGrid'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from '@/features/site/PageTitle'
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
      <PageTitle>{t('wishlist')}</PageTitle>
      <h1 className="mb-6 text-3xl font-bold">{t('wishlist')}</h1>
      {results.some(({ isPending }) => isPending) ? (
        <Loading label={t('loadingProducts')}>
          <ProductGridSkeleton count={Math.min(ids.length, 12)} />
        </Loading>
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
        <ProductGrid>
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ProductGrid>
      )}
    </>
  )
}
