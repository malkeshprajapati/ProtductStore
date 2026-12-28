import { orderValue } from './customers'
import type { Order } from './model'
import { localDay } from './pricing'

export const RANGES = [7, 30, 90] as const
export type Range = (typeof RANGES)[number]

export interface Bucket {
  /** First and last day, as YYYY-MM-DD. */
  from: string
  to: string
  revenue: number
  orders: number
}

export interface Ranked {
  key: string
  label: string
  revenue: number
  count: number
}

const daysBefore = (now: Date, days: number) =>
  localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days))

function summarise(orders: Order[]) {
  const revenue = orders.reduce((sum, order) => sum + orderValue(order), 0)
  const refunded = orders.reduce(
    (sum, { return: returned, rate }) =>
      sum + (returned?.status === 'refunded' ? returned.refund / rate : 0),
    0,
  )
  return {
    revenue,
    refunded,
    orders: orders.length,
    average: orders.length > 0 ? revenue / orders.length : 0,
  }
}

function rank(entries: { key: string; label: string; revenue: number; count: number }[]) {
  const totals = new Map<string, Ranked>()
  for (const { key, label, revenue, count } of entries) {
    const total = totals.get(key) ?? { key, label, revenue: 0, count: 0 }
    totals.set(key, { ...total, revenue: total.revenue + revenue, count: total.count + count })
  }
  return [...totals.values()].toSorted((a, b) => b.revenue - a.revenue)
}

/** Sales over the last `range` days, today included. Cancelled orders do not count. */
export function salesReport(orders: Order[], range: Range, now = new Date()) {
  const counted = orders.filter(({ status }) => status !== 'cancelled')
  const between = (from: string, to: string) =>
    counted.filter(({ placedAt }) => {
      const day = localDay(new Date(placedAt))
      return day >= from && day <= to
    })

  const current = between(daysBefore(now, range - 1), localDay(now))
  const previous = between(daysBefore(now, 2 * range - 1), daysBefore(now, range))

  // Ninety daily columns would be too thin to read, so they become weeks.
  const size = range === 90 ? 7 : 1
  const buckets: Bucket[] = []
  for (let end = 0; end < range; end += size) {
    const from = daysBefore(now, Math.min(end + size, range) - 1)
    const to = daysBefore(now, end)
    const { revenue, orders: count } = summarise(between(from, to))
    buckets.unshift({ from, to, revenue, orders: count })
  }

  return {
    totals: summarise(current),
    previous: summarise(previous),
    buckets,
    countries: rank(
      current.map((order) => ({
        key: order.country,
        label: order.country,
        revenue: orderValue(order),
        count: 1,
      })),
    ),
    products: rank(
      current.flatMap((order) =>
        order.lines.map(({ productId, title, quantity, price }) => {
          // What was paid for the items kept, with the coupon's share taken off.
          const returned =
            order.return?.status === 'refunded'
              ? (order.return.lines.find((it) => it.productId === productId)?.quantity ?? 0)
              : 0
          const paid = order.subtotal > 0 ? 1 - order.discount / order.subtotal : 0
          const kept = quantity - returned
          return {
            key: String(productId),
            label: title,
            revenue: (price * kept * paid) / order.rate,
            count: kept,
          }
        }),
      ),
    ),
    samples: current.filter(({ sample }) => sample).length,
  }
}

/** Round axis values from zero to at least `max`. */
export function axisTicks(max: number, count = 4) {
  if (max <= 0) return [0, 1]
  const rough = max / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((it) => it * power).find((it) => it >= rough)!
  const steps = Math.ceil(max / step)
  return Array.from({ length: steps + 1 }, (_, index) => index * step)
}
