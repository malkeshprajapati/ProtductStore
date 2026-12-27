import { Link } from 'react-router'
import { ProductImage } from '@/components/ui/ProductImage'
import { Rating } from '@/components/ui/Rating'
import type { ProductSummary } from '../api'
import { categoryLabel } from '../categories'
import { Price } from './Price'

export function ProductCard({ product }: { product: ProductSummary }) {
  const percent = Math.round(product.discountPercentage)

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-transparent hover:shadow-card">
      <div className="aspect-square overflow-hidden bg-surface p-5">
        <ProductImage
          src={product.thumbnail}
          alt=""
          loading="lazy"
          className="size-full transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      {percent > 0 && (
        <span className="absolute top-3 left-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
          {percent}% off
        </span>
      )}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="truncate text-xs text-muted">
          {product.brand ?? categoryLabel(product.category)}
        </p>
        <h3 className="mt-1 mb-2 line-clamp-2 text-sm leading-snug font-bold group-hover:text-brand sm:text-base">
          {/* The stretched link makes the whole card clickable. */}
          <Link
            to={`/list/${product.id}`}
            className="after:absolute after:inset-0 after:rounded-2xl"
          >
            {product.title}
          </Link>
        </h3>
        <div className="mb-3 flex items-center gap-1.5 text-xs text-muted">
          <Rating value={product.rating} />
          <span aria-hidden>{product.rating.toFixed(1)}</span>
        </div>
        <div className="mt-auto">
          <Price
            price={product.price}
            discountPercentage={product.discountPercentage}
            badge={false}
          />
        </div>
      </div>
    </article>
  )
}
