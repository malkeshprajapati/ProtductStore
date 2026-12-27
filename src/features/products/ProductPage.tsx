import { useQuery } from '@tanstack/react-query'
import { ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Rating } from '@/components/ui/Rating'
import { Skeleton } from '@/components/ui/Skeleton'
import { ApiError } from '@/lib/api-client'
import { formatPrice } from '@/lib/format'
import { productQuery, relatedQuery, type Product } from './api'
import { categoryLabel, categoryPath } from './categories'
import { Gallery } from './components/Gallery'
import { Price } from './components/Price'
import { ProductRail } from './components/ProductRail'
import { Reviews } from './components/Reviews'
import { salePrice } from './pricing'

function Details({ product }: { product: Product }) {
  const saving = product.price - salePrice(product.price, product.discountPercentage)
  const reviewCount = product.reviews.length
  const available = product.stock > 0

  const promises = [
    { icon: Truck, title: 'Delivery', text: product.shippingInformation },
    { icon: ShieldCheck, title: 'Warranty', text: product.warrantyInformation },
    { icon: RotateCcw, title: 'Returns', text: product.returnPolicy },
  ]

  return (
    <div>
      {product.brand && <p className="mb-2 text-sm font-bold text-brand">{product.brand}</p>}
      <h1 className="text-3xl font-bold text-balance sm:text-4xl">{product.title}</h1>
      <div className="mt-4 flex items-center gap-2 text-sm">
        <Rating value={product.rating} />
        <span aria-hidden className="font-bold">
          {product.rating.toFixed(1)}
        </span>
        {reviewCount > 0 && (
          <a href="#reviews" className="text-muted underline hover:text-brand">
            {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
          </a>
        )}
      </div>

      <div className="my-6 border-y border-line py-6">
        <Price large price={product.price} discountPercentage={product.discountPercentage} />
        {saving >= 0.01 && (
          <p className="mt-2 text-sm text-muted">You save {formatPrice(saving)}</p>
        )}
        <p className="mt-4 flex items-center gap-2 text-sm font-bold">
          <span
            aria-hidden
            className={`size-2.5 rounded-full ${available ? 'bg-positive' : 'bg-muted'}`}
          />
          {product.availabilityStatus}
          {available && (
            <span className="font-normal text-muted">{product.stock} available</span>
          )}
        </p>
      </div>

      <p className="leading-relaxed text-muted">{product.description}</p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-3">
        {promises.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3 rounded-2xl bg-surface p-4 text-sm sm:flex-col">
            <Icon className="size-6 shrink-0 text-brand" aria-hidden />
            <div>
              <p className="font-bold">{title}</p>
              <p className="mt-0.5 text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Specifications({ product }: { product: Product }) {
  const { width, height, depth } = product.dimensions
  const specs = [
    ['Brand', product.brand],
    ['SKU', product.sku],
    ['Weight', `${product.weight} g`],
    ['Dimensions', `${width} × ${height} × ${depth}`],
    ['Minimum order', product.minimumOrderQuantity],
  ].filter(([, value]) => value !== undefined)

  return (
    <section className="mt-16">
      <h2 className="mb-6 text-2xl font-bold">Specifications</h2>
      <div className="flex flex-col gap-8 rounded-2xl border border-line p-6 sm:flex-row sm:items-center">
        <dl className="flex-1 divide-y divide-line text-sm">
          {specs.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 sm:justify-start">
              <dt className="text-muted sm:w-48">{label}</dt>
              <dd className="text-right font-bold sm:text-left">{value}</dd>
            </div>
          ))}
        </dl>
        <img
          src={product.meta.qrCode}
          alt="Product QR code"
          className="size-32 self-center rounded-xl border border-line p-2"
        />
      </div>
    </section>
  )
}

function Related({ product }: { product: Product }) {
  const { data = [] } = useQuery(relatedQuery(product.category))
  const related = data.filter(({ id }) => id !== product.id)
  if (related.length === 0) return null

  return (
    <section className="mt-16">
      <h2 className="mb-4 text-2xl font-bold">More in {categoryLabel(product.category)}</h2>
      <ProductRail products={related} />
    </section>
  )
}

export function ProductPage() {
  const { id = '' } = useParams()
  const { data: product, isPending, error, refetch } = useQuery(productQuery(id))

  if (isPending) {
    return (
      <div role="status" aria-label="Loading product" className="grid gap-10 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-5">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-28" />
          <Skeleton className="h-40" />
        </div>
      </div>
    )
  }

  if (!product) {
    return error instanceof ApiError && error.status < 500 ? (
      <Notice title="Product not found" action={<ButtonLink to="/">Browse products</ButtonLink>}>
        It may have been removed, or the link may be wrong.
      </Notice>
    ) : (
      <Notice
        title="This product did not load"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        Check your connection and try again.
      </Notice>
    )
  }

  return (
    <>
      <title>{`${product.title} · Store`}</title>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <ol className="flex items-center gap-2">
          <li className="shrink-0">
            <Link to="/" className="hover:text-brand hover:underline">
              All products
            </Link>
          </li>
          <li className="flex shrink-0 items-center gap-2">
            <ChevronRight className="size-3.5" aria-hidden />
            <Link to={categoryPath(product.category)} className="hover:text-brand hover:underline">
              {categoryLabel(product.category)}
            </Link>
          </li>
          <li aria-current="page" className="flex min-w-0 items-center gap-2 text-ink">
            <ChevronRight className="size-3.5 shrink-0 text-muted" aria-hidden />
            <span className="truncate">{product.title}</span>
          </li>
        </ol>
      </nav>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Keyed so the gallery starts at the first image for each product. */}
        <Gallery key={product.id} images={product.images} title={product.title} />
        <Details product={product} />
      </div>
      <Specifications product={product} />
      <Reviews reviews={product.reviews} />
      <Related product={product} />
    </>
  )
}
