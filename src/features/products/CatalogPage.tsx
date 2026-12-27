import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useSearchParams, type NavigateOptions } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { catalogQuery, categoriesQuery } from './api'
import { categoryLabel } from './categories'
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

  const { data: categories = [] } = useQuery(categoriesQuery)
  const catalog = useInfiniteQuery(catalogQuery(filters))
  const products = catalog.data?.pages.flatMap((page) => page.products) ?? []
  const total = catalog.data?.pages[0]?.total

  const home = !filters.q && !filters.category
  // The showcase has its own main heading.
  const Heading = home ? 'h2' : 'h1'
  const heading = filters.q
    ? `Results for “${filters.q}”`
    : filters.category
      ? categoryLabel(filters.category)
      : 'All products'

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
            {total !== undefined && `${total} ${total === 1 ? 'product' : 'products'}`}
          </p>
        </div>
        <div className="flex w-full gap-3 sm:w-auto">
          <select
            aria-label="Category"
            value={filters.category}
            onChange={(event) => update({ q: '', category: event.target.value })}
            className={select}
          >
            <option value="">All categories</option>
            {categories.map(({ slug }) => (
              <option key={slug} value={slug}>
                {categoryLabel(slug)}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort by"
            value={filters.sort}
            // Stay at the list: on the home page it sits below the showcase.
            onChange={(event) =>
              update({ sort: event.target.value as Sort }, { preventScrollReset: true })
            }
            className={select}
          >
            {Object.entries(SORTS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {catalog.isPending ? (
        <div role="status" aria-label="Loading products" className={grid}>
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
          title="Products did not load"
          action={<Button onClick={() => void catalog.refetch()}>Try again</Button>}
        >
          Check your connection and try again.
        </Notice>
      ) : products.length === 0 ? (
        <Notice
          title="No products found"
          action={
            <Button onClick={() => update({ q: '', category: '' })}>Show all products</Button>
          }
        >
          Try a different search or category.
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
