import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { ProductImage } from '@/components/ui/ProductImage'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatPrice } from '@/lib/format'
import { showcaseQuery, type ProductSummary } from '../api'
import { categoryLabel, categoryPath, featuredFirst } from '../categories'
import { salePrice } from '../pricing'
import { ProductRail } from './ProductRail'

interface HeroProps {
  picks: ProductSummary[]
  maxDiscount: number
  loading: boolean
}

function Hero({ picks, maxDiscount, loading }: HeroProps) {
  return (
    <section className="grid items-center gap-8 overflow-hidden rounded-3xl bg-linear-120 from-ink to-brand p-6 text-white sm:p-10 lg:grid-cols-2 lg:px-14 lg:py-10">
      <div>
        <h1 className="text-4xl leading-[1.1] font-bold text-balance sm:text-5xl lg:text-6xl">
          Everything you love, in one store.
        </h1>
        <p className="mt-5 max-w-md text-lg text-white/80">
          Fashion, beauty, tech and home
          {maxDiscount > 0 && <>, with savings of up to {maxDiscount}%</>}.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="#products" variant="inverse">
            Shop all products
          </ButtonLink>
          {maxDiscount > 0 && (
            <ButtonLink
              to="#deals"
              className="border border-white/40 bg-transparent! hover:bg-white/10!"
            >
              See top deals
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
                {product.title}
              </span>
              <span className="hidden text-sm text-muted lg:block">
                {formatPrice(salePrice(product.price, product.discountPercentage))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CategoryTiles({ products }: { products: ProductSummary[] }) {
  return (
    <section className="mt-14">
      <h2 className="mb-6 text-2xl font-bold sm:text-3xl">Shop by category</h2>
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
                {categoryLabel(category)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Home page merchandising, drawn from live catalogue data. */
export function Showcase() {
  const { data: products = [], isPending } = useQuery(showcaseQuery)

  const byRating = products.toSorted((a, b) => b.rating - a.rating)
  const seen = new Set<string>()
  const bestPerCategory = featuredFirst(
    byRating.filter(({ category }) => !seen.has(category) && seen.add(category)),
  )
  const deals = products
    .filter(({ discountPercentage }) => Math.round(discountPercentage) > 0)
    .toSorted((a, b) => b.discountPercentage - a.discountPercentage)

  return (
    <>
      <Hero
        picks={bestPerCategory.slice(0, 4)}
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
      {bestPerCategory.length > 0 && <CategoryTiles products={bestPerCategory.slice(0, 8)} />}
      {deals.length > 0 && (
        <section id="deals" className="mt-14 scroll-mt-32">
          <h2 className="mb-4 text-2xl font-bold sm:text-3xl">Top deals</h2>
          <ProductRail products={deals} />
        </section>
      )}
    </>
  )
}
