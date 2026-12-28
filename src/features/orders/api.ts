import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { productQuery, type Product } from '@/features/products/api'
import { canReview, type ReviewStatus } from '@/features/products/reviews'
import { localizeProduct } from '@/features/region/localize'
import type { Language } from '@/features/region/model'
import { useRegion } from '@/features/region/useRegion'
import { readCoupon, readStore } from '@/features/store/db'
import type { StoreData } from '@/features/store/model'
import { ApiError } from '@/lib/api-client'
import { useSession } from '@/lib/session'
import { useCart } from './cart'
import type { Order, OrderLine } from './model'
import { couponProblem, localDay, priceOrder, type CouponProblem } from './pricing'

/** An order as its owner sees it: with pictures, and names in their language. */
export interface ShownOrder extends Order {
  lines: (OrderLine & {
    thumbnail?: string
    /** The state of the shopper's review, or "open" if they may write one. */
    review?: ReviewStatus | 'open'
  })[]
}

function showOrder(order: Order, store: StoreData, language: Language): ShownOrder {
  return {
    ...order,
    lines: order.lines.map((line) => {
      const product = store.products.find(({ id }) => id === line.productId)
      if (!product) return line
      const translated = product.translations?.[language]?.title
      return {
        ...line,
        title: translated ? localizeProduct(product, language).title : line.title,
        thumbnail: product.thumbnail,
        review:
          product.reviews.find(({ userId }) => userId === order.userId)?.status ??
          (canReview(store, product, order.userId) ? 'open' : undefined),
      }
    }),
  }
}

/** One shopper's orders, newest first. */
export const ordersQuery = (userId: string | undefined, language: Language) =>
  queryOptions({
    // Under "products" because it follows from the saved store, and refreshes with it.
    queryKey: ['products', 'orders', userId, language],
    queryFn: async () => {
      const store = await readStore()
      return (store?.orders ?? [])
        .filter((order) => order.userId === userId)
        .map((order) => showOrder(order, store!, language))
    },
    enabled: userId !== undefined,
  })

/** Only people with an account may look codes up. */
const couponQuery = (code: string, signedIn: boolean) =>
  queryOptions({
    queryKey: ['products', 'coupon', code],
    queryFn: async () => {
      const coupon = await readCoupon(code)
      return { coupon, uses: coupon?.used ?? 0 }
    },
    enabled: signedIn && code !== '',
  })

export type LineProblem = 'gone' | 'soldOut' | 'tooMany'

function lineProblem(product: Product | undefined, quantity: number): LineProblem | null {
  if (!product) return 'gone'
  if (product.stock < 1) return 'soldOut'
  return quantity > product.stock ? 'tooMany' : null
}

/** The cart with current products, prices and problems. */
export function usePricedCart() {
  const cart = useCart()
  const signedIn = useSession() !== null
  const { key: region, country, regions, quote } = useRegion()
  const results = useQueries({
    queries: cart.lines.map(({ id }) => productQuery(String(id), region)),
  })
  const { data: found, isLoading: checking } = useQuery(couponQuery(cart.coupon, signedIn))

  const lines = cart.lines.map((line, index) => {
    const { data, error } = results[index]!
    const product = error instanceof ApiError && error.status === 404 ? undefined : data
    return {
      ...line,
      product,
      problem: lineProblem(product, line.quantity),
      price: product ? quote(product).sale : 0,
    }
  })
  const priced = lines.filter(({ product }) => product)
  const { subtotal } = priceOrder(priced, undefined, country, regions)
  const problem: CouponProblem | 'logIn' | null = !cart.coupon
    ? null
    : !signedIn
      ? 'logIn'
      : checking
        ? null
        : couponProblem(
            found?.coupon ?? undefined,
            { subtotal, uses: found?.uses ?? 0, today: localDay() },
            country,
            regions,
          )
  const coupon = cart.coupon && !checking && !problem ? (found?.coupon ?? undefined) : undefined

  return {
    lines,
    coupon: { code: cart.coupon, value: found?.coupon ?? null, problem, applied: !!coupon },
    totals: priceOrder(priced, coupon, country, regions),
    pending: checking || results.some(({ isPending }) => isPending),
    failed: results.some(
      ({ error, data }) => error && !data && !(error instanceof ApiError && error.status === 404),
    ),
    retry: () => results.forEach((result) => result.isError && void result.refetch()),
    ready: lines.length > 0 && lines.every((line) => !line.problem),
  }
}
