import type { ProductSummary } from '../api'
import { ProductCard } from './ProductCard'

/** One row of products: swipeable on small screens, five across on large ones. */
export function ProductRail({ products }: { products: ProductSummary[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-8 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0">
      {products.slice(0, 5).map((product) => (
        <li key={product.id} className="w-44 shrink-0 snap-start sm:w-56 lg:w-auto">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}
