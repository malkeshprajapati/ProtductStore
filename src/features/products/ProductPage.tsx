import { useQuery } from '@tanstack/react-query'
import { ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Rating } from '@/components/ui/Rating'
import { Skeleton } from '@/components/ui/Skeleton'
import { AddToCart } from '@/features/orders/components/AddToCart'
import { useRegion } from '@/features/region/useRegion'
import { WishlistButton } from '@/features/wishlist/WishlistButton'
import { ApiError } from '@/lib/api-client'
import { NOT_SOLD_HERE, productQuery, relatedQuery, useCategoryName, type Product } from './api'
import { categoryPath } from './categories'
import { Gallery } from './components/Gallery'
import { Price } from './components/Price'
import { ProductRail } from './components/ProductRail'
import { Reviews } from './components/Reviews'

const STOCK = {
  'In Stock': 'stock.in',
  'Low Stock': 'stock.low',
  'Out of Stock': 'stock.out',
} as const

/** Tax and delivery, as they apply in the shopper's country. */
function CountryTerms({ sale }: { sale: number }) {
  const { country, name, t, money } = useRegion()
  const { tax, shipping } = country
  const free =
    shipping.fee === 0 || (shipping.freeOver !== null && sale >= shipping.freeOver)

  return (
    <div className="mt-2 space-y-1 text-sm text-muted">
      {tax.rate > 0 && (
        <p>{t(tax.included ? 'taxIncluded' : 'taxExcluded', { rate: tax.rate, tax: tax.name })}</p>
      )}
      <p>
        {free
          ? t('deliveryFree', { country: name })
          : t('deliveryFee', { country: name, amount: money(shipping.fee) })}
        {' · '}
        {t('deliveryDays', { min: shipping.minDays, max: shipping.maxDays })}
      </p>
      {!free && shipping.freeOver !== null && (
        <p>{t('deliveryFreeOver', { amount: money(shipping.freeOver) })}</p>
      )}
    </div>
  )
}

function Details({ product }: { product: Product }) {
  const { t, money, number, quote } = useRegion()
  const { list, sale } = quote(product)
  const saving = list - sale
  const status = product.availabilityStatus
  const reviewCount = product.reviews.length
  const available = product.stock > 0

  const promises = [
    { icon: Truck, title: t('delivery'), text: product.shippingInformation },
    { icon: ShieldCheck, title: t('warranty'), text: product.warrantyInformation },
    { icon: RotateCcw, title: t('returns'), text: product.returnPolicy },
  ]

  return (
    <div>
      {product.brand && <p className="mb-2 text-sm font-bold text-brand">{product.brand}</p>}
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-3xl font-bold text-balance sm:text-4xl">
          <bdi>{product.title}</bdi>
        </h1>
        <WishlistButton product={product} className="border border-line" />
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm">
        {product.rating > 0 && (
          <>
            <Rating value={product.rating} />
            <span aria-hidden className="font-bold">
              {number(Number(product.rating.toFixed(1)), 1)}
            </span>
          </>
        )}
        {reviewCount > 0 && (
          <a href="#reviews" className="text-muted underline hover:text-brand">
            {t('reviewCount', { n: reviewCount })}
          </a>
        )}
      </div>

      <div className="my-6 border-y border-line py-6">
        <Price large product={product} />
        {saving >= 0.01 && (
          <p className="mt-2 text-sm text-muted">{t('youSave', { amount: money(saving) })}</p>
        )}
        <CountryTerms sale={sale} />
        <p className="mt-4 flex items-center gap-2 text-sm font-bold">
          <span
            aria-hidden
            className={`size-2.5 rounded-full ${available ? 'bg-positive' : 'bg-muted'}`}
          />
          {Object.hasOwn(STOCK, status) ? t(STOCK[status as keyof typeof STOCK]) : status}
          {available && (
            <span className="font-normal text-muted">{t('available', { n: product.stock })}</span>
          )}
        </p>
        <AddToCart key={product.id} product={product} />
      </div>

      <p className="leading-relaxed text-muted">
        <bdi>{product.description}</bdi>
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-3">
        {promises.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3 rounded-2xl bg-surface p-4 text-sm sm:flex-col">
            <Icon className="size-6 shrink-0 text-brand" aria-hidden />
            <div>
              <p className="font-bold">{title}</p>
              <p className="mt-0.5 text-muted">
                <bdi>{text}</bdi>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Specifications({ product }: { product: Product }) {
  const { t, number } = useRegion()
  const { width, height, depth } = product.dimensions
  const specs = [
    [t('brand'), product.brand],
    [t('sku'), product.sku],
    [t('weight'), t('grams', { n: product.weight })],
    [t('dimensions'), [width, height, depth].map((side) => number(side)).join(' × ')],
    [t('minimumOrder'), number(product.minimumOrderQuantity)],
  ].filter(([, value]) => value !== undefined)

  return (
    <section className="mt-16">
      <h2 className="mb-6 text-2xl font-bold">{t('specifications')}</h2>
      <div className="flex flex-col gap-8 rounded-2xl border border-line p-6 sm:flex-row sm:items-center">
        <dl className="flex-1 divide-y divide-line text-sm">
          {specs.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 sm:justify-start">
              <dt className="text-muted sm:w-48">{label}</dt>
              <dd className="text-end font-bold sm:text-start">{value}</dd>
            </div>
          ))}
        </dl>
        {product.meta.qrCode && (
          <img
            src={product.meta.qrCode}
            alt={t('qrCode')}
            className="size-32 self-center rounded-xl border border-line p-2"
          />
        )}
      </div>
    </section>
  )
}

function Related({ product }: { product: Product }) {
  const { key: region, t } = useRegion()
  const categoryName = useCategoryName()
  const { data = [] } = useQuery(relatedQuery(product.category, region))
  const related = data.filter(({ id }) => id !== product.id)
  if (related.length === 0) return null

  return (
    <section className="mt-16">
      <h2 className="mb-4 text-2xl font-bold">
        {t('moreIn', { category: categoryName(product.category) })}
      </h2>
      <ProductRail products={related} />
    </section>
  )
}

export function ProductPage() {
  const { id = '' } = useParams()
  const { key: region, name, t } = useRegion()
  const categoryName = useCategoryName()
  const { data: product, isPending, error, refetch } = useQuery(productQuery(id, region))

  if (isPending) {
    return (
      <div role="status" aria-label={t('loadingProduct')} className="grid gap-10 lg:grid-cols-2">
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

  // A product can be withdrawn while it is open; the copy already loaded must not linger.
  const withdrawn = error instanceof ApiError && error.status === 404
  if (!product || withdrawn) {
    const elsewhere = withdrawn && error.message === NOT_SOLD_HERE
    return error instanceof ApiError && error.status < 500 ? (
      <Notice
        title={elsewhere ? t('notSoldHere', { country: name }) : t('notFound')}
        action={<ButtonLink to="/">{t('browse')}</ButtonLink>}
      >
        {t(elsewhere ? 'notSoldHereHelp' : 'notFoundHelp')}
      </Notice>
    ) : (
      <Notice
        title={t('productFailed')}
        action={<Button onClick={() => void refetch()}>{t('tryAgain')}</Button>}
      >
        {t('checkConnection')}
      </Notice>
    )
  }

  return (
    <>
      <title>{`${product.title} · Store`}</title>
      <nav aria-label={t('breadcrumb')} className="mb-6 text-sm text-muted">
        <ol className="flex items-center gap-2">
          <li className="shrink-0">
            <Link to="/" className="hover:text-brand hover:underline">
              {t('allProducts')}
            </Link>
          </li>
          <li className="flex shrink-0 items-center gap-2">
            <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
            <Link to={categoryPath(product.category)} className="hover:text-brand hover:underline">
              {categoryName(product.category)}
            </Link>
          </li>
          <li aria-current="page" className="flex min-w-0 items-center gap-2 text-ink">
            <ChevronRight className="size-3.5 shrink-0 rtl:-scale-x-100 text-muted" aria-hidden />
            <bdi className="truncate">{product.title}</bdi>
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
