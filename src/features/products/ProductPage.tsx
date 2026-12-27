import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, PackageCheck, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Rating } from '@/components/ui/Rating'
import { Skeleton } from '@/components/ui/Skeleton'
import { ApiError } from '@/lib/api-client'
import { productQuery, type Product } from './api'
import { Gallery } from './components/Gallery'
import { Price } from './components/Price'
import { Reviews } from './components/Reviews'

function Details({ product }: { product: Product }) {
  const { width, height, depth } = product.dimensions
  const category = product.category.replaceAll('-', ' ')

  const promises = [
    { icon: PackageCheck, text: `${product.availabilityStatus} (${product.stock})` },
    { icon: Truck, text: product.shippingInformation },
    { icon: ShieldCheck, text: product.warrantyInformation },
    { icon: RotateCcw, text: product.returnPolicy },
  ]
  const specs = [
    ['Brand', product.brand],
    ['SKU', product.sku],
    ['Weight', `${product.weight} g`],
    ['Dimensions', `${width} × ${height} × ${depth}`],
    ['Minimum order', product.minimumOrderQuantity],
  ].filter(([, value]) => value !== undefined)

  return (
    <div>
      <Link
        to={`/?category=${encodeURIComponent(product.category)}`}
        className="text-sm font-bold text-brand capitalize hover:underline"
      >
        {category}
      </Link>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{product.title}</h1>
      <div className="mt-3 mb-6 flex items-center gap-2 text-sm text-muted">
        <Rating value={product.rating} />
        <span aria-hidden>{product.rating.toFixed(1)}</span>
      </div>
      <Price large price={product.price} discountPercentage={product.discountPercentage} />
      <p className="mt-6 leading-relaxed text-muted">{product.description}</p>

      <ul className="my-8 grid gap-4 rounded-2xl bg-surface p-5 text-sm sm:grid-cols-2">
        {promises.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <Icon className="size-5 shrink-0 text-brand" aria-hidden />
            {text}
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <dl className="flex-1 divide-y divide-line text-sm">
          {specs.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 first:pt-0">
              <dt className="text-muted">{label}</dt>
              <dd className="text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <img src={product.meta.qrCode} alt="Product QR code" className="size-28" />
      </div>
    </div>
  )
}

export function ProductPage() {
  const { id = '' } = useParams()
  const { data: product, isPending, error, refetch } = useQuery(productQuery(id))

  if (isPending) {
    return (
      <div role="status" aria-label="Loading product" className="grid gap-10 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-2xl" />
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
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All products
      </Link>
      <div className="grid gap-10 lg:grid-cols-2">
        {/* Keyed so the gallery starts at the first image for each product. */}
        <Gallery key={product.id} images={product.images} title={product.title} />
        <Details product={product} />
      </div>
      <Reviews reviews={product.reviews} />
    </>
  )
}
