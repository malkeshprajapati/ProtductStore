import type { StoreData } from '@/features/store/model'
import type { Order } from './model'

export interface CustomerRecord {
  note: string
  /** Stops new orders. */
  blocked: boolean
}

export const NO_RECORD: CustomerRecord = { note: '', blocked: false }

export interface CustomerSummary extends CustomerRecord {
  id: string
  name: string
  email: string
  phone: string
  /** Newest first. */
  orders: Order[]
  /** In US dollars, less refunds, at the rates of the day of each order. */
  spent: number
}

/** What an order brought in, in US dollars. */
export const orderValue = ({ status, total, rate, return: returned }: Order) =>
  status === 'cancelled'
    ? 0
    : (total - (returned?.status === 'refunded' ? returned.refund : 0)) / rate

/** Everyone who has ordered, latest first, with the details from their latest order. */
export function listCustomers({ orders, customers }: StoreData): CustomerSummary[] {
  const byUser = new Map<string, Order[]>()
  for (const order of orders) {
    const own = byUser.get(order.userId)
    if (own) own.push(order)
    else byUser.set(order.userId, [order])
  }
  return [...byUser].map(([id, own]) => ({
    ...(customers[id] ?? NO_RECORD),
    ...own[0]!.customer,
    id,
    orders: own,
    spent: own.reduce((sum, order) => sum + orderValue(order), 0),
  }))
}

/** Changes the record of one customer. */
export const updateCustomer = (
  store: StoreData,
  id: string,
  change: Partial<CustomerRecord>,
): StoreData => ({
  ...store,
  customers: { ...store.customers, [id]: { ...(store.customers[id] ?? NO_RECORD), ...change } },
})

/** Removes someone's personal details, and keeps the orders for the accounts. */
export const eraseCustomer = (store: StoreData, id: string): StoreData => ({
  ...updateCustomer(store, id, { note: '' }),
  orders: store.orders.map((order) =>
    order.userId === id
      ? {
          ...order,
          customer: { name: 'Erased customer', email: '', phone: '' },
          address: { line1: '', line2: '', city: '', region: '', postcode: '' },
          return: order.return && { ...order.return, reason: '' },
        }
      : order,
  ),
  products: store.products.map((product) =>
    product.reviews.some(({ userId }) => userId === id)
      ? {
          ...product,
          reviews: product.reviews.map((review) =>
            review.userId === id ? { ...review, reviewerName: 'Anonymous' } : review,
          ),
        }
      : product,
  ),
})
