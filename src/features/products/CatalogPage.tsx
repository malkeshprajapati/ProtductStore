import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { catalogQuery, categoriesQuery } from './api'
import { InfiniteScrollTrigger } from './components/InfiniteScrollTrigger'
import { ProductCard } from './components/ProductCard'
import { SearchBox } from './components/SearchBox'
import { readFilters, SORTS, writeFilters, type CatalogFilters, type Sort } from './filters'

const grid = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4'
const select =
  'h-11 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-sm transition-colors hover:border-muted md:flex-none'

export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const update = (change: Partial<CatalogFilters>, replace = false) =>
    setParams(writeFilters({ ...filters, ...change }), { replace })

  const { data: categories = [] } = useQuery(categoriesQuery)
  const catalog = useInfiniteQuery(catalogQuery(filters))
  const products = catalog.data?.pages.flatMap((page) => page.products) ?? []
  const total = catalog.data?.pages[0]?.total

  const categoryName = categories.find(({ slug }) => slug === filters.category)?.name
  const heading = filters.q ? `Results for “${filters.q}”` : (categoryName ?? 'All products')

  return (
    <>
      <title>{`${heading} · Store`}</title>
      <div className="mb-8 flex flex-col gap-3 md:flex-row">
        <SearchBox
          value={filters.q}
          // Refining a search replaces the history entry instead of adding one per pause.
          onSearch={(q) => update({ q, category: '' }, filters.q !== '')}
        />
        <div className="flex gap-3">
          <select
            aria-label="Category"
            value={filters.category}
            onChange={(event) => update({ q: '', category: event.target.value })}
            className={select}
          >
            <option value="">All categories</option>
            {categories.map(({ slug, name }) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort by"
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value as Sort })}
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

      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h1 className="min-w-0 text-3xl font-bold break-words">{heading}</h1>
        <p aria-live="polite" className="shrink-0 text-sm text-muted">
          {total !== undefined && `${total} ${total === 1 ? 'product' : 'products'}`}
        </p>
      </div>

      {catalog.isPending ? (
        <div role="status" aria-label="Loading products" className={grid}>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-square rounded-2xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-5 w-1/3" />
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
