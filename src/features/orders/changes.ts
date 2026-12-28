import { findCountry, quote, type RegionKey } from '@/features/region/model'
import { visibleProducts } from '@/features/store/catalog'
import type { StoreData } from '@/features/store/model'
import type { Address, Customer, Order, OrderStatus, Payment } from './model'
import { couponProblem, localDay, priceOrder, refundFor } from './pricing'

/** Each function here takes the latest saved store and returns the changed one. */

/** Thrown when the store changed under the shopper, who must look at the cart again. */
export class CartChangedError extends Error {}

/** Thrown when the store no longer accepts orders from this shopper. */
export class CustomerBlockedError extends Error {}

export interface OrderRequest {
  userId: string
  region: RegionKey
  lines: { id: number; quantity: number }[]
  coupon: string
  customer: Customer
  address: Address
  payment: Payment
  /** The total the shopper agreed to. */
  total: number
}

const adjustStock = (
  products: StoreData['products'],
  lines: { productId: number; quantity: number }[],
  sign: 1 | -1,
) => {
  const change = new Map(lines.map(({ productId, quantity }) => [productId, sign * quantity]))
  return products.map((it) =>
    change.has(it.id) ? { ...it, stock: it.stock + change.get(it.id)! } : it,
  )
}

const countCoupon = (coupons: StoreData['coupons'], code: string, by: 1 | -1) =>
  coupons.map((it) => (it.code === code ? { ...it, used: Math.max(0, (it.used ?? 0) + by) } : it))

/** Takes the stock and records the order, which becomes the first in the list. */
export function placeOrder(store: StoreData, request: OrderRequest, now = new Date()): StoreData {
  if (store.customers[request.userId]?.blocked) throw new CustomerBlockedError()
  const country = findCountry(store.regions, request.region.country)
  if (country.code !== request.region.country || request.lines.length === 0) {
    throw new CartChangedError()
  }
  const products = new Map(visibleProducts(store).map((it) => [it.id, it]))
  const lines = request.lines.map(({ id, quantity }) => {
    const product = products.get(id)
    if (
      !product ||
      product.unavailableIn?.includes(country.code) ||
      !Number.isInteger(quantity) ||
      quantity < Math.max(1, product.minimumOrderQuantity) ||
      quantity > product.stock
    ) {
      throw new CartChangedError()
    }
    const { title, sku } = product
    return { productId: id, title, sku, quantity, price: quote(product, country, store.regions).sale }
  })

  const coupon = store.coupons.find(({ code }) => code === request.coupon)
  const totals = priceOrder(lines, coupon, country, store.regions)
  if (request.coupon) {
    const check = { subtotal: totals.subtotal, uses: coupon?.used ?? 0, today: localDay(now) }
    if (couponProblem(coupon, check, country, store.regions)) throw new CartChangedError()
  }
  if (totals.total !== request.total) throw new CartChangedError()

  const at = now.toISOString()
  const number =
    store.orders.reduce(
      (highest, it) => Math.max(highest, it.number),
      store.lastOrder ?? 1000,
    ) + 1
  const order: Order = {
    ...totals,
    number,
    userId: request.userId,
    placedAt: at,
    status: 'placed',
    history: [{ status: 'placed', at }],
    country: country.code,
    currency: country.currency,
    rate: store.regions.rates[country.currency] ?? 1,
    wholePrices: country.wholePrices,
    language: request.region.language,
    taxName: country.tax.name,
    taxRate: country.tax.rate,
    taxIncluded: country.tax.included,
    customer: request.customer,
    address: request.address,
    payment: request.payment,
    lines,
    coupon: request.coupon,
    tracking: '',
    return: null,
  }
  return {
    ...store,
    orders: [order, ...store.orders],
    lastOrder: number,
    products: adjustStock(store.products, lines, -1),
    coupons: countCoupon(store.coupons, request.coupon, 1),
  }
}

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: 'packed',
  packed: 'shipped',
  shipped: 'delivered',
}

const editOrder = (store: StoreData, number: number, edit: (order: Order) => Order): StoreData => ({
  ...store,
  orders: store.orders.map((order) => (order.number === number ? edit(order) : order)),
})

const withStatus = (order: Order, status: OrderStatus): Order => ({
  ...order,
  status,
  history: [...order.history, { status, at: new Date().toISOString() }],
})

/** Moves an order one step on. Does nothing if someone else already did. */
export const advanceOrder = (
  store: StoreData,
  number: number,
  to: OrderStatus,
  tracking = '',
): StoreData =>
  editOrder(store, number, (order) =>
    NEXT_STATUS[order.status] === to
      ? { ...withStatus(order, to), tracking: tracking || order.tracking }
      : order,
  )

/** Cancels an order that has not left, and returns its items to stock. */
export function cancelOrder(store: StoreData, number: number, from: OrderStatus[]): StoreData {
  const order = store.orders.find((it) => it.number === number)
  if (!order || !from.includes(order.status)) return store
  return {
    ...editOrder(store, number, (it) => withStatus(it, 'cancelled')),
    products: order.sample ? store.products : adjustStock(store.products, order.lines, 1),
    coupons: countCoupon(store.coupons, order.coupon, -1),
  }
}

export const requestReturn = (
  store: StoreData,
  number: number,
  lines: { productId: number; quantity: number }[],
  reason: string,
): StoreData =>
  editOrder(store, number, (order) =>
    order.status === 'delivered' && !order.return && lines.length > 0
      ? {
          ...order,
          return: {
            status: 'requested',
            reason,
            requestedAt: new Date().toISOString(),
            lines,
            refund: refundFor(order, lines),
          },
        }
      : order,
  )

export const decideReturn = (
  store: StoreData,
  number: number,
  status: 'approved' | 'rejected',
): StoreData =>
  editOrder(store, number, (order) =>
    order.return?.status === 'requested'
      ? { ...order, return: { ...order.return, status } }
      : order,
  )

/** Closes an approved return once the items are back. */
export function refundReturn(store: StoreData, number: number, restock: boolean): StoreData {
  const order = store.orders.find((it) => it.number === number)
  const returned = order?.return
  if (returned?.status !== 'approved') return store
  return {
    ...editOrder(store, number, (it) => ({
      ...it,
      return: { ...returned, status: 'refunded' },
    })),
    products:
      restock && !order?.sample
        ? adjustStock(store.products, returned.lines, 1)
        : store.products,
  }
}
