import { useQuery } from '@tanstack/react-query'
import { Fragment, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { ProductImage } from '@/components/ui/ProductImage'
import { Skeleton, SkeletonLine } from '@/components/ui/Skeleton'
import { lastLayout } from '@/features/home/layout'
import {
  rowProducts,
  sectionsOf,
  sectionState,
  type HomeSection,
  type SectionType,
} from '@/features/home/model'
import { Slides } from '@/features/home/Slides'
import { Perks, PromoTiles } from '@/features/home/Tiles'
import { useRegion } from '@/features/region/useRegion'
import { useSite } from '@/features/site/useSite'
import { pickOr } from '@/features/store/catalog'
import { DEALS_LIMIT, HERO_LIMIT, TILE_LIMIT, type HomeContent } from '@/features/store/model'
import { homeQuery, showcaseQuery, useCategoryName, type ProductSummary } from '../api'
import { categoryPath, featuredFirst } from '../categories'
import { ProductRail, ProductRailSkeleton } from './ProductRail'

const banner =
  'grid items-center gap-8 overflow-hidden rounded-3xl p-6 sm:p-10 lg:grid-cols-2 lg:px-14 lg:py-10'
const tileGrid = 'grid grid-cols-4 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-8'

interface HeroProps {
  content: HomeContent['hero']
  picks: ProductSummary[]
  maxDiscount: number
  showDeals: boolean
}

function Hero({ content, picks, maxDiscount, showDeals }: HeroProps) {
  const { t, money, quote } = useRegion()
  const savings = content.showSavings && maxDiscount > 0
  return (
    <section className={`${banner} bg-linear-120 from-ink to-brand text-white`}>
      <div>
        <h1 className="text-4xl leading-[1.1] font-bold text-balance sm:text-5xl lg:text-6xl">
          {content.title}
        </h1>
        <p className="mt-5 max-w-md text-lg text-white/80">
          {content.text}
          {savings && t('heroSavings', { n: maxDiscount })}
          {/* The default text is a phrase; the owner's may already end a sentence. */}
          {(savings || !/[.!?…।؟]$/.test(content.text)) && t('stop')}
        </p>
        <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
          <ButtonLink to="#products" variant="inverse">
            {t('shopAll')}
          </ButtonLink>
          {showDeals && (
            <ButtonLink
              to="#deals"
              className="border border-white/40 bg-transparent! hover:bg-white/10!"
            >
              {t('seeDeals')}
            </ButtonLink>
          )}
        </div>
      </div>
      <ul className="grid grid-cols-4 gap-3 lg:grid-cols-2 lg:gap-4">
        {picks.map((product, index) => (
          <li key={product.id} className={index % 2 ? 'lg:translate-y-3' : 'lg:-translate-y-3'}>
            <Link
              to={`/list/${product.id}`}
              className="group flex h-full flex-col rounded-2xl bg-white p-2 text-ink outline-white lg:p-4"
            >
              <ProductImage
                src={product.thumbnail}
                alt=""
                className="aspect-square w-full transition-transform duration-500 group-hover:scale-105 lg:aspect-auto lg:h-28"
              />
              <span className="sr-only lg:not-sr-only lg:mt-3 lg:truncate lg:text-sm lg:font-bold">
                <bdi>{product.title}</bdi>
              </span>
              <span className="hidden text-sm text-muted lg:block">
                {money(quote(product).sale)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CategoryTiles({ title, products }: { title: string; products: ProductSummary[] }) {
  const categoryName = useCategoryName()
  return (
    <section>
      <h2 className="mb-6 text-2xl font-bold sm:text-3xl">{title}</h2>
      <ul className={tileGrid}>
        {products.map(({ category, thumbnail }) => (
          <li key={category}>
            <Link to={categoryPath(category)} className="group block rounded-2xl text-center">
              <span className="block aspect-square overflow-hidden rounded-2xl bg-surface p-3 transition-colors group-hover:bg-brand-soft">
                <ProductImage
                  src={thumbnail}
                  alt=""
                  className="size-full transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="mt-2.5 block text-xs font-bold group-hover:text-brand sm:text-sm">
                {categoryName(category)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

const outlines: Record<SectionType, ReactNode> = {
  hero: (
    <div className={`${banner} bg-line/60`}>
      <div className="min-w-0">
        <SkeletonLine light className="h-10 sm:h-13 lg:h-16.5" width="w-11/12" />
        <SkeletonLine light className="h-10 sm:h-13 lg:h-16.5" width="w-3/5" />
        <SkeletonLine light className="h-10 sm:hidden" width="w-2/5" />
        <SkeletonLine light className="mt-5 h-7" width="w-96" />
        <SkeletonLine light className="h-7" width="w-40" />
        <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
          <Skeleton light className="h-11 rounded-pill sm:w-40" />
          <Skeleton light className="h-11 rounded-pill sm:w-34" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3 lg:grid-cols-2 lg:gap-4">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className={slot % 2 ? 'lg:translate-y-3' : 'lg:-translate-y-3'}>
            <Skeleton light className="aspect-square rounded-2xl lg:aspect-auto lg:h-49" />
          </div>
        ))}
      </div>
    </div>
  ),
  categories: (
    <div>
      <SkeletonLine className="mb-6 h-8 sm:h-9" width="w-64" />
      <div className={tileGrid}>
        {Array.from({ length: TILE_LIMIT }, (_, slot) => (
          <div key={slot}>
            <Skeleton className="aspect-square rounded-2xl" />
            <SkeletonLine className="mx-auto mt-2.5 h-4 w-3/4 sm:h-5" width="w-full" />
          </div>
        ))}
      </div>
    </div>
  ),
  deals: <RowSkeleton />,
  products: <RowSkeleton />,
  slides: <Skeleton className="h-88 rounded-3xl sm:h-96" />,
  promos: (
    <div className="grid gap-4 sm:grid-cols-3 lg:gap-5">
      {[0, 1, 2].map((slot) => (
        <Skeleton key={slot} className="h-48 rounded-2xl sm:h-60" />
      ))}
    </div>
  ),
  perks: (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {[0, 1, 2].map((slot) => (
        <Skeleton key={slot} className="h-20 rounded-2xl" />
      ))}
    </div>
  ),
}

function RowSkeleton() {
  return (
    <div>
      <SkeletonLine className="mb-4 h-8 sm:h-9" width="w-40" />
      <ProductRailSkeleton />
    </div>
  )
}

export function ShowcaseSkeleton() {
  return (
    <div aria-hidden className="space-y-14">
      {lastLayout.get().map((type, index) => (
        <Fragment key={index}>{outlines[type]}</Fragment>
      ))}
    </div>
  )
}

function ProductRow({ section, products }: { section: HomeSection; products: ProductSummary[] }) {
  const { t } = useRegion()
  const { title, category, source } = section
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="min-w-0 text-2xl font-bold break-words sm:text-3xl">{title}</h2>
        {category && source !== 'chosen' && (
          <Link
            to={categoryPath(category)}
            aria-label={`${t('seeAll')}: ${title}`}
            className="shrink-0 text-sm font-bold text-brand hover:underline"
          >
            {t('seeAll')}
          </Link>
        )}
      </div>
      <ProductRail products={products} />
    </section>
  )
}

/** The home page: the sections arranged in the admin panel, or the best of the catalogue. */
export function Showcase() {
  const { key: region } = useRegion()
  const { data: home } = useQuery(homeQuery(region))
  const { data: products = [], isPending } = useQuery(showcaseQuery(region))
  const { site } = useSite()
  const loaded = home && !isPending

  const byRating = products.toSorted((a, b) => b.rating - a.rating)
  const seen = new Set<string>()
  const bestPerCategory = featuredFirst(
    byRating.filter(({ category }) => !seen.has(category) && seen.add(category)),
  )
  const deals = products
    .filter(({ discountPercentage }) => Math.round(discountPercentage) > 0)
    .toSorted((a, b) => b.discountPercentage - a.discountPercentage)

  const live = loaded ? sectionsOf(home).filter((it) => sectionState(it) === 'Visible') : []
  // Leaves out sections with nothing to show.
  const sections = live.filter((section) => {
    if (section.type === 'categories') return bestPerCategory.length > 0
    if (section.type === 'deals') return deals.length > 0
    if (section.type === 'products') return rowProducts(section, products).length > 0
    return section.type === 'hero' || section.items.length > 0
  })
  const has = (type: SectionType) => sections.some((it) => it.type === type)

  const layout = sections.map(({ type }) => type).join()
  useEffect(() => {
    if (loaded && layout !== lastLayout.get().join()) {
      lastLayout.set(layout ? (layout.split(',') as SectionType[]) : [])
    }
  }, [loaded, layout])

  if (!loaded) return <ShowcaseSkeleton />

  const show = (section: HomeSection) => {
    switch (section.type) {
      case 'hero':
        return (
          <Hero
            content={home.hero}
            showDeals={has('deals')}
            picks={pickOr(home.hero.productIds, products, ({ id }) => id, bestPerCategory).slice(
              0,
              HERO_LIMIT,
            )}
            // Rounded like the badges on the cards, so the two always agree.
            maxDiscount={Math.round(deals[0]?.discountPercentage ?? 0)}
          />
        )
      case 'categories':
        return (
          <CategoryTiles
            title={home.categories.title}
            products={pickOr(
              home.categories.slugs,
              bestPerCategory,
              ({ category }) => category,
              bestPerCategory,
            ).slice(0, TILE_LIMIT)}
          />
        )
      case 'deals':
        return (
          <section id="deals" className="scroll-mt-32">
            <h2 className="mb-4 text-2xl font-bold sm:text-3xl">{home.deals.title}</h2>
            <ProductRail
              products={pickOr(home.deals.productIds, deals, ({ id }) => id, deals).slice(
                0,
                DEALS_LIMIT,
              )}
            />
          </section>
        )
      case 'products':
        return <ProductRow section={section} products={rowProducts(section, products)} />
      case 'slides':
        return <Slides slides={section.items} />
      case 'promos':
        return <PromoTiles title={section.title} items={section.items} />
      case 'perks':
        return <Perks title={section.title} items={section.items} />
    }
  }

  return (
    <>
      {/* The main banner has the main heading. */}
      {!has('hero') && <h1 className="sr-only">{site.name}</h1>}
      <div className="space-y-14">
        {sections.map((section) => (
          <Fragment key={section.id}>{show(section)}</Fragment>
        ))}
      </div>
    </>
  )
}
