import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { SlidersHorizontal } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useSearchParams, type NavigateOptions } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'
import { brandsQuery, catalogQuery, categoriesQuery, useCategoryName } from './api'
import { ActiveFilters, FilterPanel } from './components/Filters'
import { InfiniteScrollTrigger } from './components/InfiniteScrollTrigger'
import { ProductCard } from './components/ProductCard'
import { Showcase } from './components/Showcase'
import {
  countRefinements,
  inCurrency,
  NO_REFINEMENTS,
  readFilters,
  SORTS,
  writeFilters,
  type CatalogFilters,
  type Refinements,
  type Sort,
} from './filters'

const grid = 'grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4'
const select =
  'h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm transition-colors hover:border-muted sm:flex-none'

export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const { key: region, country, t } = useRegion()
  const filters = inCurrency(readFilters(params), country.currency)
  const update = (change: Partial<CatalogFilters>, options?: NavigateOptions) =>
    setParams(writeFilters({ ...filters, ...change }), options)
  // Stay at the list: on the home page it sits below the showcase.
  const refine = (change: Partial<Refinements>) =>
    update(change, { preventScrollReset: true, replace: true })
  const refinements = countRefinements(filters)

  const { data: categories = [] } = useQuery(categoriesQuery(region))
  const categoryName = useCategoryName()
  const { data: brands } = useQuery(brandsQuery(filters, region))
  const [open, setOpen] = useState(false)
  const panel = useId()
  const toggle = useRef<HTMLButtonElement>(null)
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
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <select
            aria-label={t('category')}
            value={filters.category}
            onChange={(event) => 
              update({ ...NO_REFINEMENTS, q: '', category: event.target.value })
            }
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
          {brands && (
            <Button
              ref={toggle}
              variant="secondary"
              aria-expanded={open}
              aria-controls={panel}
              onClick={() => setOpen(!open)}
              className="w-full font-normal sm:w-auto"
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              {refinements > 0 ? t('filtersOn', { n: refinements }) : t('filters')}
            </Button>
          )}
        </div>
      </div>
      {brands && open && (
        <FilterPanel
          id={panel}
          filters={filters}
          onChange={refine}
          brands={brands}
          total={total}
          onClose={() => {
            setOpen(false)
            toggle.current?.focus({ preventScroll: true })
          }}
        />
      )}
      {brands && <ActiveFilters filters={filters} onChange={refine} />}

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
            refinements > 0 ? (
              <Button onClick={() => refine(NO_REFINEMENTS)}>{t('clearFilters')}</Button>
            ) : (
              <Button onClick={() => update({ q: '', category: '' })}>{t('showAll')}</Button>
            )
          }
        >
          {t(refinements > 0 ? 'noProductsFiltered' : 'noProductsHelp')}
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
