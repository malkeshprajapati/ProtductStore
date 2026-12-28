import type { Language } from '@/features/region/model'

export const ORDER_STATUSES = ['placed', 'packed', 'shipped', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const RETURN_STATUSES = ['requested', 'approved', 'rejected', 'refunded'] as const
export type ReturnStatus = (typeof RETURN_STATUSES)[number]

/** How the shopper chose to pay. No payment is ever taken. */
export const PAYMENTS = ['card', 'cash'] as const
export type Payment = (typeof PAYMENTS)[number]

export interface OrderLine {
  productId: number
  title: string
  sku: string
  quantity: number
  /** What one cost, after any product discount. */
  price: number
}

export interface Totals {
  subtotal: number
  discount: number
  shipping: number
  /** Contained in the total either way; `taxIncluded` says whether prices already had it. */
  tax: number
  total: number
}

export interface Customer {
  name: string
  email: string
  phone: string
}

export interface Address {
  line1: string
  line2: string
  city: string
  region: string
  postcode: string
}

export interface OrderReturn {
  status: ReturnStatus
  reason: string
  requestedAt: string
  lines: { productId: number; quantity: number }[]
  refund: number
}

/** A record of what was agreed, so later changes to products or countries do not alter it. */
export interface Order extends Totals {
  number: number
  userId: string
  placedAt: string
  status: OrderStatus
  history: { status: OrderStatus; at: string }[]
  country: string
  currency: string
  /** Units of the currency per US dollar on the day. */
  rate: number
  wholePrices: boolean
  language: Language
  taxName: string
  taxRate: number
  taxIncluded: boolean
  customer: Customer
  address: Address
  payment: Payment
  lines: OrderLine[]
  coupon: string
  tracking: string
  return: OrderReturn | null
  /** Invented for demonstrations; it never took any stock. */
  sample?: true
}

export const COUPON_KINDS = ['percent', 'fixed', 'shipping'] as const
export type CouponKind = (typeof COUPON_KINDS)[number]

export interface Coupon {
  /** Upper case. */
  code: string
  kind: CouponKind
  /** A percentage, or an amount in US dollars. */
  value: number
  /** In US dollars; zero for no minimum. */
  minSpend: number
  /** Country codes; empty means everywhere. */
  countries: string[]
  /** First and last day, as YYYY-MM-DD; empty for no limit. */
  startsOn: string
  endsOn: string
  /** How many orders may use it. */
  limit: number | null
  enabled: boolean
  /** How many orders have used it, leaving out cancelled ones. */
  used?: number
}
