import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Product } from '@/features/products/api'
import { DEFAULT_REGIONS, findCountry } from '@/features/region/model'
import { setPreference } from '@/features/region/preference'
import { readStore, updateStore } from '@/features/store/db'
import { createStore, parseStore, type StoreData } from '@/features/store/model'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'
import { clearCart, getCart, setCoupon, setQuantity } from './cart'
import {
  advanceOrder,
  cancelOrder,
  CartChangedError,
  decideReturn,
  placeOrder,
  refundReturn,
  requestReturn,
  type OrderRequest,
} from './changes'
import type { Coupon } from './model'
import { couponProblem, priceOrder } from './pricing'

const product = (id: number, change: Partial<Product> = {}): Product => ({
  id,
  title: `Product ${id}`,
  category: 'beauty',
  price: 20,
  discountPercentage: 0,
  rating: 4,
  thumbnail: `/${id}.webp`,
  description: 'A product.',
  stock: 5,
  sku: `SKU-${id}`,
  weight: 1,
  dimensions: { width: 1, height: 1, depth: 1 },
  warrantyInformation: '1 year warranty',
  shippingInformation: 'Ships in 1 week',
  availabilityStatus: 'In Stock',
  returnPolicy: 'No return policy',
  minimumOrderQuantity: 1,
  reviews: [],
  images: [`/${id}.webp`],
  meta: { qrCode: '/qr.png' },
  ...change,
})

const coupon = (change: Partial<Coupon> = {}): Coupon => ({
  code: 'SAVE10',
  kind: 'percent',
  value: 10,
  minSpend: 0,
  countries: [],
  startsOn: '',
  endsOn: '',
  limit: null,
  enabled: true,
  ...change,
})

const base = (): StoreData => ({
  ...createStore([product(1), product(2, { minimumOrderQuantity: 3 })], ['beauty']),
  coupons: [coupon()],
})

const request = (change: Partial<OrderRequest> = {}): OrderRequest => ({
  userId: '1',
  region: { country: 'US', language: 'en' },
  lines: [{ id: 1, quantity: 2 }],
  coupon: '',
  customer: { name: 'Emily Johnson', email: 'emily@example.com', phone: '555' },
  address: { line1: '1 Main St', line2: '', city: 'Austin', region: 'TX', postcode: '73301' },
  payment: 'card',
  // 2 × $20, and $5 delivery.
  total: 45,
  ...change,
})

const country = (code: string) => findCountry(DEFAULT_REGIONS, code)
const stockOf = (store: StoreData, id = 1) => store.products.find((it) => it.id === id)!.stock

beforeEach(() => {
  setSession(session)
  setPreference({ country: undefined, language: undefined })
  clearCart()
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
  }
  mockApi((url) => {
    if (url.pathname.endsWith('/categories')) return json([{ slug: 'beauty' }])
    const id = /\/products\/(\d+)$/.exec(url.pathname)?.[1]
    const products = [product(1), product(2, { minimumOrderQuantity: 3 })]
    if (id) return json(products.find((it) => String(it.id) === id))
    return json({ products, total: 2, skip: 0 })
  })
})

describe('totals', () => {
  const lines = [{ price: 30, quantity: 2 }]

  it('adds tax on top, or reports the part already in the price', () => {
    const taxed = { ...country('US'), tax: { name: 'Sales tax', rate: 10, included: false } }
    expect(priceOrder(lines, undefined, taxed, DEFAULT_REGIONS)).toEqual({
      subtotal: 60,
      discount: 0,
      shipping: 0,
      tax: 6,
      total: 66,
    })
    const included = { ...taxed, tax: { ...taxed.tax, included: true } }
    expect(priceOrder(lines, undefined, included, DEFAULT_REGIONS)).toMatchObject({
      tax: 5.45,
      total: 60,
    })
  })

  it('applies each kind of coupon, and free delivery after the discount', () => {
    const price = (change: Partial<Coupon>) =>
      priceOrder(lines, coupon(change), country('US'), DEFAULT_REGIONS)
    // 60 − 6 still earns free delivery over 50; 60 − 15 does not.
    expect(price({})).toMatchObject({ discount: 6, shipping: 0, total: 54 })
    expect(price({ kind: 'fixed', value: 15 })).toMatchObject({ shipping: 5, total: 50 })
    expect(price({ kind: 'fixed', value: 500 })).toMatchObject({ discount: 60, total: 5 })
    const small = [{ price: 10, quantity: 1 }]
    expect(
      priceOrder(small, coupon({ kind: 'shipping' }), country('US'), DEFAULT_REGIONS).total,
    ).toBe(10)
  })

  it('says why a coupon does not apply', () => {
    const problem = (change: Partial<Coupon>, uses = 0) =>
      couponProblem(
        coupon(change),
        { subtotal: 1000, uses, today: '2027-01-15' },
        country('IN'),
        DEFAULT_REGIONS,
      )
    expect(problem({})).toBeNull()
    expect(problem({ enabled: false })).toBe('unknown')
    expect(problem({ startsOn: '2027-01-16' })).toBe('unknown')
    expect(problem({ endsOn: '2027-01-14' })).toBe('ended')
    expect(problem({ endsOn: '2027-01-15' })).toBeNull()
    expect(problem({ limit: 2 }, 2)).toBe('ended')
    expect(problem({ countries: ['US'] })).toBe('elsewhere')
    // US$20 is ₹1,860.
    expect(problem({ minSpend: 20 })).toBe('minimum')
  })
})

describe('placing an order', () => {
  it('takes the stock and keeps a record', () => {
    const store = placeOrder(base(), request())
    expect(store.orders[0]).toMatchObject({ number: 1001, status: 'placed', total: 45 })
    expect(stockOf(store)).toBe(3)
    expect(placeOrder(store, request()).orders.map(({ number }) => number)).toEqual([1002, 1001])
  })

  it.each([
    ['more than is in stock', { lines: [{ id: 1, quantity: 6 }] }],
    ['less than one', { lines: [{ id: 1, quantity: 0 }] }],
    ['a product that is gone', { lines: [{ id: 9, quantity: 1 }] }],
    ['a price that has changed', { total: 44 }],
    ['a coupon that does not exist', { coupon: 'NOPE' }],
    ['a country that is not open', { region: { country: 'FR', language: 'en' as const } }],
  ])('refuses %s', (_, change) => {
    expect(() => placeOrder(base(), request(change))).toThrow(CartChangedError)
  })

  it('sells a single one, whatever minimum the demo catalogue gives', () => {
    const store = placeOrder(base(), request({ lines: [{ id: 2, quantity: 1 }], total: 25 }))
    expect(store.orders[0]!.lines[0]).toMatchObject({ productId: 2, quantity: 1 })
  })

  it('never sells the same item twice', async () => {
    const order = (store: StoreData) =>
      placeOrder(store, request({ lines: [{ id: 1, quantity: 3 }], total: 60 }))
    const results = await Promise.allSettled([updateStore(order, base()), updateStore(order, base())])
    expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected'])
    expect((results[1] as PromiseRejectedResult).reason).toBeInstanceOf(CartChangedError)
    const saved = (await readStore())!
    expect([saved.orders.length, stockOf(saved)]).toEqual([1, 2])
  })
})

describe('after an order', () => {
  const delivered = () =>
    (['packed', 'shipped', 'delivered'] as const).reduce(
      (store, status) => advanceOrder(store, 1001, status),
      placeOrder({ ...base() }, request({ coupon: 'SAVE10', total: 41 })),
    )

  it('returns the stock once when cancelled, and only before shipping', () => {
    const placed = placeOrder(base(), request())
    const cancelled = cancelOrder(placed, 1001, ['placed'])
    expect(stockOf(cancelled)).toBe(5)
    expect(stockOf(cancelOrder(cancelled, 1001, ['placed']))).toBe(5)
    expect(cancelOrder(delivered(), 1001, ['placed']).orders[0]!.status).toBe('delivered')
  })

  it('cannot skip a step', () => {
    expect(advanceOrder(placeOrder(base(), request()), 1001, 'delivered').orders[0]!.status).toBe(
      'placed',
    )
  })

  it('refunds what was paid for the items, without delivery, and restocks', () => {
    let store = requestReturn(delivered(), 1001, [{ productId: 1, quantity: 1 }], 'Too small')
    // One of two $20 items at 10% off.
    expect(store.orders[0]!.return).toMatchObject({ status: 'requested', refund: 18 })
    expect(refundReturn(store, 1001, true)).toBe(store)
    store = refundReturn(decideReturn(store, 1001, 'approved'), 1001, true)
    expect(store.orders[0]!.return!.status).toBe('refunded')
    expect(stockOf(store)).toBe(4)
    expect(stockOf(refundReturn(store, 1001, true))).toBe(4)
  })
})

it('upgrades version 2, and checks orders and coupons on import', () => {
  const store = placeOrder(base(), request())
  expect(parseStore(JSON.stringify(store))).toEqual(store)
  const { products, categories, home, homeTranslations, regions } = store
  const old = { version: 2, products, categories, home, homeTranslations, regions }
  expect(parseStore(JSON.stringify(old))).toMatchObject({ version: 5, orders: [], coupons: [] })
  const broken = { ...store, orders: [{ ...store.orders[0], status: 'lost' }] }
  expect(() => parseStore(JSON.stringify(broken))).toThrow('order')
})

it('buys something, starting from the API’s catalogue', async () => {
  const router = renderApp('/list/1')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Increase quantity' }))
  await user.click(screen.getByRole('button', { name: 'Add to cart' }))
  expect(screen.getByText('Added. 2 in your cart.')).toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'Cart, 2 items' }))
  await user.click(await screen.findByRole('link', { name: 'Checkout' }))
  await user.type(await screen.findByLabelText('Street address'), '1 Main St')
  await user.type(screen.getByLabelText('City'), 'Austin')
  await user.type(screen.getByLabelText('Postcode'), '73301')
  await user.click(screen.getByRole('button', { name: 'Place order' }))

  expect(await screen.findByText('Thank you. Your order is placed.')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/orders/1001')
  expect(getCart().lines).toEqual([])
  expect(stockOf((await readStore())!)).toBe(3)

  await user.click(screen.getByRole('button', { name: 'Cancel order' }))
  await user.click(screen.getByRole('button', { name: 'Cancel order' }))
  expect(await screen.findByText('Cancelled')).toBeInTheDocument()
  expect(stockOf((await readStore())!)).toBe(5)
})

it('applies a coupon, and stops a cart that asks for too much', async () => {
  await updateStore((store) => store, base())
  setQuantity(1, 9)
  renderApp('/cart')
  const user = userEvent.setup()
  expect(await screen.findByText(/Only 5 in stock/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Decrease quantity' }))
  expect(getCart().lines).toEqual([{ id: 1, quantity: 5 }])
  expect(await screen.findByRole('link', { name: 'Checkout' })).toBeInTheDocument()

  await user.type(screen.getByLabelText('Coupon code'), 'nope{Enter}')
  expect(await screen.findByText('This code is not valid.')).toBeInTheDocument()
  await user.clear(screen.getByLabelText('Coupon code'))
  await user.type(screen.getByLabelText('Coupon code'), 'save10{Enter}')
  expect(await screen.findByText('SAVE10 applied.')).toBeInTheDocument()
  const summary = screen.getByRole('region', { name: 'Order summary' })
  expect(within(summary).getByText('$90.00')).toBeInTheDocument()
})

it('shows a shopper only their own orders', async () => {
  await updateStore((store) => placeOrder(store, request({ userId: '2' })), base())
  const router = renderApp('/orders')
  expect(await screen.findByText('You have no orders yet')).toBeInTheDocument()
  await act(() => router.navigate('/orders/1001'))
  expect(await screen.findByText('Order not found')).toBeInTheDocument()
})

it('takes an order through delivery and a return in the admin panel', async () => {
  await updateStore((store) => placeOrder(store, request()), base())
  const router = renderApp('/admin/orders')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('link', { name: '1001' }))
  await user.click(await screen.findByRole('button', { name: 'Mark as packed' }))
  await user.type(await screen.findByLabelText('Tracking number (optional)'), 'TRACK-9')
  await user.click(screen.getByRole('button', { name: 'Mark as shipped' }))
  await user.click(await screen.findByRole('button', { name: 'Mark as delivered' }))
  expect(await screen.findByText('Delivered')).toBeInTheDocument()

  await act(() => router.navigate('/orders/1001'))
  expect(await screen.findByText('Tracking number: TRACK-9')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Return items' }))
  await user.selectOptions(screen.getByLabelText('How many of Product 1 to return'), '2')
  await user.type(screen.getByLabelText('Why are you returning them?'), 'Wrong colour')
  await user.click(screen.getByRole('button', { name: 'Request return' }))
  expect(await screen.findByText(/Return requested/)).toBeInTheDocument()

  await act(() => router.navigate('/admin/orders?status=returns'))
  await user.click(await screen.findByRole('link', { name: '1001' }))
  await user.click(await screen.findByRole('button', { name: 'Approve return' }))
  await user.click(await screen.findByRole('button', { name: /mark as refunded/ }))
  await waitFor(async () => expect(stockOf((await readStore())!)).toBe(5))
})

it('creates a coupon in the admin panel', async () => {
  await updateStore((store) => store, base())
  renderApp('/admin/coupons/new')
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Code'), 'save10')
  await user.type(screen.getByLabelText('Percentage'), '25')
  await user.click(screen.getByLabelText('India'))
  await user.click(screen.getByRole('button', { name: 'Save coupon' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('already a coupon called SAVE10')
  await user.type(screen.getByLabelText('Code'), '-IN')
  await user.click(screen.getByRole('button', { name: 'Save coupon' }))
  const row = (await screen.findByRole('link', { name: 'SAVE10-IN' })).closest('tr')!
  expect(row).toHaveTextContent('25% off')
  expect(row).toHaveTextContent('India')
  setCoupon('')
})
