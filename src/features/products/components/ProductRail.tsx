import type { ProductSummary } from '../api'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

// The room below is for the shadows of the cards, so it does not count as space between sections.
const rail =
  '-mx-4 -mb-8 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-8 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0'
const item = 'w-44 shrink-0 snap-start sm:w-56 lg:w-auto'

/** One row of products: swipeable on small screens, five across on large ones. */
export function ProductRail({ products }: { products: ProductSummary[] }) {
  return (
    <ul className={rail}>
      {products.slice(0, 5).map((product) => (
        <li key={product.id} className={item}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}

export function ProductRailSkeleton() {
  return (
    <ul aria-hidden className={rail}>
      {[0, 1, 2, 3, 4].map((index) => (
        <li key={index} className={item}>
          <ProductCardSkeleton />
        </li>
      ))}
    </ul>
  )
}
