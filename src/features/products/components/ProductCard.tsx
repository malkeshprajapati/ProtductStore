import { Link } from 'react-router'
import { ProductImage } from '@/components/ui/ProductImage'
import { Rating } from '@/components/ui/Rating'
import type { ProductSummary } from '../api'
import { Price } from './Price'

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <article className="group relative flex flex-col">
      <div className="mb-3 aspect-square overflow-hidden rounded-2xl bg-surface p-4">
        <ProductImage
          src={product.thumbnail}
          alt=""
          loading="lazy"
          className="size-full transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <p className="truncate text-xs text-muted capitalize">
        {product.brand ?? product.category.replaceAll('-', ' ')}
      </p>
      <h2 className="mt-1 line-clamp-2 leading-snug font-bold group-hover:text-brand">
        {/* The stretched link makes the whole card clickable. */}
        <Link to={`/list/${product.id}`} className="after:absolute after:inset-0">
          {product.title}
        </Link>
      </h2>
      <div className="mt-1.5 mb-2 flex items-center gap-1.5 text-xs text-muted">
        <Rating value={product.rating} />
        <span aria-hidden>{product.rating.toFixed(1)}</span>
      </div>
      <Price price={product.price} discountPercentage={product.discountPercentage} />
    </article>
  )
}
