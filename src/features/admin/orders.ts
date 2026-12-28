import type { CouponKind, Order, OrderStatus } from '@/features/orders/model'
import { formatMoney } from '@/features/region/model'

export const STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'Placed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const COUPON_LABELS: Record<CouponKind, string> = {
  percent: 'Percentage off',
  fixed: 'Amount off (US$)',
  shipping: 'Free delivery',
}

export const needsReturnAction = (order: Order) =>
  order.return?.status === 'requested' || order.return?.status === 'approved'

export const orderMoney = (order: Order, amount: number) =>
  formatMoney(amount, { ...order, code: order.country }, 'en')

const time = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
export const formatTime = (iso: string) => time.format(new Date(iso))
