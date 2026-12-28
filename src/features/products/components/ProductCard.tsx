import { Link } from 'react-router'
import { ProductImage } from '@/components/ui/ProductImage'
import { Rating } from '@/components/ui/Rating'
import { useRegion } from '@/features/region/useRegion'
import { WishlistButton } from '@/features/wishlist/WishlistButton'
import { useCategoryName, type ProductSummary } from '../api'
import { Price } from './Price'

export function ProductCard({ product }: { product: ProductSummary }) {
  const { t, number } = useRegion()
  const categoryName = useCategoryName()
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
        <span className="absolute top-3 start-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
          {t('percentOff', { n: percent })}
        </span>
      )}
      {/* Above the stretched link. */}
      <WishlistButton product={product} className="absolute end-2 top-2 z-1" />
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="truncate text-xs text-muted">
          {product.brand ?? categoryName(product.category)}
        </p>
        <h3 className="mt-1 mb-2 line-clamp-2 text-sm leading-snug font-bold group-hover:text-brand sm:text-base">
          {/* The stretched link makes the whole card clickable. */}
          <Link
            to={`/list/${product.id}`}
            className="after:absolute after:inset-0 after:rounded-2xl"
          >
            <bdi>{product.title}</bdi>
          </Link>
        </h3>
        {product.rating > 0 && (
          <div className="mb-3 flex items-center gap-1.5 text-xs text-muted">
            <Rating value={product.rating} />
            <span aria-hidden>{number(Number(product.rating.toFixed(1)), 1)}</span>
          </div>
        )}
        <div className="mt-auto">
          <Price product={product} badge={false} />
        </div>
      </div>
    </article>
  )
}
