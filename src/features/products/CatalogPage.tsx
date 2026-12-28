import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useSearchParams, type NavigateOptions } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'
import { catalogQuery, categoriesQuery, useCategoryName } from './api'
import { InfiniteScrollTrigger } from './components/InfiniteScrollTrigger'
import { ProductCard } from './components/ProductCard'
import { Showcase } from './components/Showcase'
import { readFilters, SORTS, writeFilters, type CatalogFilters, type Sort } from './filters'

const grid = 'grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4'
const select =
  'h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm transition-colors hover:border-muted sm:flex-none'

export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const update = (change: Partial<CatalogFilters>, options?: NavigateOptions) =>
    setParams(writeFilters({ ...filters, ...change }), options)

  const { key: region, t } = useRegion()
  const { data: categories = [] } = useQuery(categoriesQuery(region))
  const categoryName = useCategoryName()
  const catalog = useInfiniteQuery(catalogQuery(filters, region))
  const products = catalog.data?.pages.flatMap((page) => page.products) ?? []
  const total = catalog.data?.pages[0]?.total

  const home = !filters.q && !filters.category
  // The showcase has its own main heading.
  const Heading = home ? 'h2' : 'h1'
  const heading = filters.q
    ? t('resultsFor', { q: filters.q })
    : filters.category
      ? categoryName(filters.category)
      : t('allProducts')

  return (
    <>
      <title>{`${heading} · Store`}</title>
      {home && <Showcase />}

      <div
        id="products"
        className={`mb-6 flex scroll-mt-32 flex-wrap items-end justify-between gap-4 ${home ? 'mt-10' : ''}`}
      >
        <div className="min-w-0">
          <Heading className="text-2xl font-bold break-words sm:text-3xl">{heading}</Heading>
          <p aria-live="polite" className="mt-1 min-h-5 text-sm text-muted">
            {total !== undefined && t('productCount', { n: total })}
          </p>
        </div>
        <div className="flex w-full gap-3 sm:w-auto">
          <select
            aria-label={t('category')}
            value={filters.category}
            onChange={(event) => update({ q: '', category: event.target.value })}
            className={select}
          >
            <option value="">{t('allCategories')}</option>
            {categories.map(({ slug, name }) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label={t('sortBy')}
            value={filters.sort}
            // Stay at the list: on the home page it sits below the showcase.
            onChange={(event) =>
              update({ sort: event.target.value as Sort }, { preventScrollReset: true })
            }
            className={select}
          >
            {(Object.keys(SORTS) as Sort[]).map((value) => (
              <option key={value} value={value}>
                {t(`sort.${value}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {catalog.isPending ? (
        <div role="status" aria-label={t('loadingProducts')} className={grid}>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-line">
              <Skeleton className="aspect-square rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-6 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : catalog.isLoadingError ? (
        <Notice
          title={t('productsFailed')}
          action={<Button onClick={() => void catalog.refetch()}>{t('tryAgain')}</Button>}
        >
          {t('checkConnection')}
        </Notice>
      ) : products.length === 0 ? (
        <Notice
          title={t('noProducts')}
          action={
            <Button onClick={() => update({ q: '', category: '' })}>{t('showAll')}</Button>
          }
        >
          {t('noProductsHelp')}
        </Notice>
      ) : (
        <>
          <ul className={grid}>
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {catalog.hasNextPage && (
            <InfiniteScrollTrigger
              loading={catalog.isFetching}
              failed={catalog.isFetchNextPageError}
              onLoadMore={() => void catalog.fetchNextPage()}
            />
          )}
        </>
      )}
    </>
  )
}
