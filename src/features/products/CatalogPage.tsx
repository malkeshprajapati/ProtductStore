import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { SlidersHorizontal } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useSearchParams, type NavigateOptions } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Loading } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from '@/features/site/PageTitle'
import { brandsQuery, catalogQuery, categoriesQuery, useCategoryName } from './api'
import { ActiveFilters, FilterPanel } from './components/Filters'
import { InfiniteScrollTrigger } from './components/InfiniteScrollTrigger'
import { ProductCard } from './components/ProductCard'
import { ProductGrid, ProductGridSkeleton } from './components/ProductGrid'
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
    // At once, or a tick would lag behind the click and a quick second one could undo it.
    update(change, { preventScrollReset: true, replace: true, flushSync: true })
  const refinements = countRefinements(filters)

  const { data: categories = [] } = useQuery(categoriesQuery(region))
  const categoryName = useCategoryName()
  const { data: brands, isError: noBrands } = useQuery(brandsQuery(filters, region))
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
      <PageTitle>{heading}</PageTitle>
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
          {/* In its place from the start, so that the list does not move when it can be used. */}
          {brands !== null && !noBrands && (
            <Button
              ref={toggle}
              variant="secondary"
              disabled={!brands}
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
        <Loading label={t('loadingProducts')}>
          <ProductGridSkeleton />
        </Loading>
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
          <ProductGrid
            aria-busy={catalog.isPlaceholderData}
            // Shown until the list just asked for arrives.
            className={catalog.isPlaceholderData ? 'opacity-60' : ''}
          >
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ProductGrid>
          {catalog.hasNextPage && !catalog.isPlaceholderData && (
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
