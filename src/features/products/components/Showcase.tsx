import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { ProductImage } from '@/components/ui/ProductImage'
import { Skeleton } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'
import { pickOr } from '@/features/store/catalog'
import { DEALS_LIMIT, HERO_LIMIT, TILE_LIMIT, type HomeContent } from '@/features/store/model'
import { homeQuery, showcaseQuery, useCategoryName, type ProductSummary } from '../api'
import { categoryPath, featuredFirst } from '../categories'
import { ProductRail } from './ProductRail'

interface HeroProps {
  content: HomeContent['hero']
  picks: ProductSummary[]
  maxDiscount: number
  showDeals: boolean
  loading: boolean
}

function Hero({ content, picks, maxDiscount, showDeals, loading }: HeroProps) {
  const { t, money, quote } = useRegion()
  const savings = content.showSavings && maxDiscount > 0
  return (
    <section className="grid items-center gap-8 overflow-hidden rounded-3xl bg-linear-120 from-ink to-brand p-6 text-white sm:p-10 lg:grid-cols-2 lg:px-14 lg:py-10">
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
        <div className="mt-8 flex flex-wrap gap-3">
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
        {loading &&
          [0, 1, 2, 3].map((slot) => (
            <li key={slot} className="aspect-square rounded-2xl bg-white/10 lg:aspect-auto lg:h-50" />
          ))}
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
    <section className="mt-14">
      <h2 className="mb-6 text-2xl font-bold sm:text-3xl">{title}</h2>
      <ul className="grid grid-cols-4 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-8">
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

/** Home page merchandising: the admin panel's choices, or the best of the catalogue. */
export function Showcase() {
  const { key: region } = useRegion()
  const { data: home } = useQuery(homeQuery(region))
  const { data: products = [], isPending } = useQuery(showcaseQuery(region))
  if (!home) return <Skeleton className="h-96 rounded-3xl" />

  const byRating = products.toSorted((a, b) => b.rating - a.rating)
  const seen = new Set<string>()
  const bestPerCategory = featuredFirst(
    byRating.filter(({ category }) => !seen.has(category) && seen.add(category)),
  )
  const deals = products
    .filter(({ discountPercentage }) => Math.round(discountPercentage) > 0)
    .toSorted((a, b) => b.discountPercentage - a.discountPercentage)

  const heroPicks = pickOr(home.hero.productIds, products, ({ id }) => id, bestPerCategory)
  const tiles = pickOr(
    home.categories.slugs,
    bestPerCategory,
    ({ category }) => category,
    bestPerCategory,
  )
  const dealPicks = pickOr(home.deals.productIds, deals, ({ id }) => id, deals)
  const showDeals = home.deals.enabled && deals.length > 0

  return (
    <>
      <Hero
        content={home.hero}
        showDeals={showDeals}
        picks={heroPicks.slice(0, HERO_LIMIT)}
        loading={isPending}
        // Rounded like the badges on the cards, so the two always agree.
        maxDiscount={Math.round(deals[0]?.discountPercentage ?? 0)}
      />
      {isPending && (
        <div aria-hidden className="mt-14 space-y-14">
          <Skeleton className="h-48" />
          <Skeleton className="h-96" />
        </div>
      )}
      {home.categories.enabled && tiles.length > 0 && (
        <CategoryTiles title={home.categories.title} products={tiles.slice(0, TILE_LIMIT)} />
      )}
      {showDeals && (
        <section id="deals" className="mt-14 scroll-mt-32">
          <h2 className="mb-4 text-2xl font-bold sm:text-3xl">{home.deals.title}</h2>
          <ProductRail products={dealPicks.slice(0, DEALS_LIMIT)} />
        </section>
      )}
    </>
  )
}
