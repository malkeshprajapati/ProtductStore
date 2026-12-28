import { roundMoney, type Country, type Regions } from '@/features/region/model'
import type { Coupon, Order, Totals } from './model'

const inCurrency = (dollars: number, country: Country, regions: Regions) =>
  roundMoney(dollars * (regions.rates[country.currency] ?? 1), country)

/** What an order costs. A coupon is assumed to be valid; see `couponProblem`. */
export function priceOrder(
  lines: { price: number; quantity: number }[],
  coupon: Coupon | undefined,
  country: Country,
  regions: Regions,
): Totals {
  const exact = { currency: country.currency, wholePrices: false }
  const subtotal = roundMoney(
    lines.reduce((sum, { price, quantity }) => sum + price * quantity, 0),
    exact,
  )
  let discount = 0
  if (coupon?.kind === 'percent') discount = roundMoney((subtotal * coupon.value) / 100, country)
  if (coupon?.kind === 'fixed') discount = inCurrency(coupon.value, country, regions)
  discount = Math.min(discount, subtotal)

  const goods = subtotal - discount
  const { fee, freeOver } = country.shipping
  const free = coupon?.kind === 'shipping' || (freeOver !== null && goods >= freeOver)
  const shipping = free ? 0 : fee

  const rate = country.tax.rate / 100
  const tax = roundMoney(country.tax.included ? goods - goods / (1 + rate) : goods * rate, exact)
  return {
    subtotal,
    discount,
    shipping,
    tax,
    total: roundMoney(goods + shipping + (country.tax.included ? 0 : tax), exact),
  }
}

export type CouponProblem = 'unknown' | 'ended' | 'elsewhere' | 'minimum'

export function couponProblem(
  coupon: Coupon | undefined,
  { subtotal, uses, today }: { subtotal: number; uses: number; today: string },
  country: Country,
  regions: Regions,
): CouponProblem | null {
  if (!coupon?.enabled || (coupon.startsOn && today < coupon.startsOn)) return 'unknown'
  if ((coupon.endsOn && today > coupon.endsOn) || (coupon.limit !== null && uses >= coupon.limit)) {
    return 'ended'
  }
  if (coupon.countries.length > 0 && !coupon.countries.includes(country.code)) return 'elsewhere'
  return subtotal < minimumSpend(coupon, country, regions) ? 'minimum' : null
}

export const minimumSpend = ({ minSpend }: Coupon, country: Country, regions: Regions) =>
  inCurrency(minSpend, country, regions)

/** The share of what was paid for these items, leaving out delivery. */
export function refundFor(order: Order, lines: { productId: number; quantity: number }[]) {
  const value = lines.reduce((sum, { productId, quantity }) => {
    const line = order.lines.find((it) => it.productId === productId)
    return sum + (line ? line.price * Math.min(quantity, line.quantity) : 0)
  }, 0)
  if (order.subtotal === 0) return 0
  const paid = order.total - order.shipping
  return roundMoney((value / order.subtotal) * paid, { ...order, wholePrices: false })
}

/** Today where the shopper is, as YYYY-MM-DD. */
export const localDay = (date = new Date()) => {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
