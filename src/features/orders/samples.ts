import { quote } from '@/features/region/model'
import { visibleProducts } from '@/features/store/catalog'
import type { StoreData } from '@/features/store/model'
import type { Order, OrderStatus } from './model'
import { priceOrder, refundFor } from './pricing'

const COUNT = 240
const DAYS = 180
const DAY = 24 * 60 * 60 * 1000

const FIRST = ['Aisha', 'Ben', 'Chitra', 'Daniel', 'Elena', 'Farid', 'Grace', 'Hassan']
const LAST = ['Khan', 'Miller', 'Nair', 'Osman', 'Patel']

/** Repeatable random numbers from 0 to 1 (mulberry32). */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const STEPS: OrderStatus[] = ['placed', 'packed', 'shipped', 'delivered']

/** Invented orders for demonstrations. They are marked as samples and take no stock. */
export function sampleOrders(store: StoreData, now = new Date()): Order[] {
  const next = random(7)
  const pick = <T>(items: T[]) => items[Math.floor(next() * items.length)]!
  const countries = store.regions.countries.filter(({ enabled }) => enabled)
  const all = visibleProducts(store)
  // A few cars would hide everything else in the figures.
  const everyday = all.filter(({ price }) => price < 300)
  const products = everyday.length > 0 ? everyday : all
  if (products.length === 0) return []

  return Array.from({ length: COUNT }, (_, index) => {
    // Busier lately, as in a growing store.
    const age = DAYS * next() ** 1.4
    const placed = new Date(now.getTime() - age * DAY)
    const country = pick(countries)
    const lines = [...new Set(Array.from({ length: 1 + Math.floor(next() * 3) }, () => pick(products)))]
      .filter(({ unavailableIn }) => !unavailableIn?.includes(country.code))
      .map((product) => ({
        productId: product.id,
        title: product.title,
        sku: product.sku,
        quantity: 1 + Math.floor(next() * 2),
        price: quote(product, country, store.regions).sale,
      }))
    const cancelled = next() < 0.05
    const steps = cancelled ? 1 : age > 6 ? 4 : age > 3 ? 3 : age > 1 ? 2 : 1
    const history = STEPS.slice(0, steps).map((status, step) => ({
      status,
      at: new Date(placed.getTime() + step * DAY).toISOString(),
    }))
    if (cancelled) history.push({ status: 'cancelled', at: placed.toISOString() })
    const person = Math.floor(next() * FIRST.length * LAST.length)
    const first = FIRST[person % FIRST.length]!
    const last = LAST[Math.floor(person / FIRST.length)]!

    const order: Order = {
      ...priceOrder(lines, undefined, country, store.regions),
      sample: true,
      number: 0,
      userId: `sample-${person + 1}`,
      placedAt: placed.toISOString(),
      status: history.at(-1)!.status,
      history,
      country: country.code,
      currency: country.currency,
      rate: store.regions.rates[country.currency] ?? 1,
      wholePrices: country.wholePrices,
      language: 'en',
      taxName: country.tax.name,
      taxRate: country.tax.rate,
      taxIncluded: country.tax.included,
      customer: {
        name: `${first} ${last}`,
        email: `${first}.${last}@example.com`.toLowerCase(),
        phone: '000 000 0000',
      },
      address: {
        line1: `${1 + (index % 90)} Sample Street`,
        line2: '',
        city: 'Sampleton',
        region: '',
        postcode: '00000',
      },
      payment: next() < 0.75 ? 'card' : 'cash',
      lines,
      coupon: '',
      tracking: '',
      return: null,
    }
    if (order.status === 'delivered' && next() < 0.06) {
      const returned = [{ productId: lines[0]!.productId, quantity: 1 }]
      order.return = {
        status: 'refunded',
        reason: 'Sample return',
        requestedAt: history.at(-1)!.at,
        lines: returned,
        refund: refundFor(order, returned),
      }
    }
    return order
  })
    .filter(({ lines }) => lines.length > 0)
    .toSorted((a, b) => a.placedAt.localeCompare(b.placedAt))
    // Below 1001, where real order numbers begin.
    .map((order, index) => ({ ...order, number: index + 1 }))
}

export const withSamples = (store: StoreData): StoreData => ({
  ...store,
  orders: [...store.orders.filter(({ sample }) => !sample), ...sampleOrders(store)].toSorted(
    (a, b) => b.placedAt.localeCompare(a.placedAt),
  ),
})

export const withoutSamples = (store: StoreData): StoreData => ({
  ...store,
  orders: store.orders.filter(({ sample }) => !sample),
})
