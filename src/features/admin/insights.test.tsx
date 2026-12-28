import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { advanceOrder, CustomerBlockedError, placeOrder } from '@/features/orders/changes'
import { eraseCustomer, listCustomers, orderValue, updateCustomer } from '@/features/orders/customers'
import type { Order } from '@/features/orders/model'
import { axisTicks, salesReport } from '@/features/orders/sales'
import { withoutSamples, withSamples } from '@/features/orders/samples'
import type { Product } from '@/features/products/api'
import { addReview, moderateReview } from '@/features/products/reviews'
import { setPreference } from '@/features/region/preference'
import { describeChange, withActivity } from '@/features/store/activity'
import { updateStore } from '@/features/store/db'
import { createStore, parseStore, type StoreData } from '@/features/store/model'
import { setSession } from '@/lib/session'
import { fake, PASSWORD } from '@/test/fake-firebase'
import { json, mockApi, renderApp, session } from '@/test/utils'

const product = (id: number, change: Partial<Product> = {}): Product => ({
  id,
  title: `Product ${id}`,
  category: 'beauty',
  price: 20,
  discountPercentage: 0,
  rating: 2,
  thumbnail: `/${id}.webp`,
  description: 'A product.',
  stock: 50,
  sku: `SKU-${id}`,
  weight: 1,
  dimensions: { width: 1, height: 1, depth: 1 },
  warrantyInformation: '1 year warranty',
  shippingInformation: 'Ships in 1 week',
  availabilityStatus: 'In Stock',
  returnPolicy: 'No return policy',
  minimumOrderQuantity: 1,
  reviews: [{ rating: 2, comment: 'Old one', date: '2025-04-30T09:41:02Z', reviewerName: 'Zed' }],
  images: [`/${id}.webp`],
  meta: { qrCode: '/qr.png' },
  ...change,
})

const base = () => createStore([product(1), product(2)], ['beauty'])

const place = (store: StoreData, userId = '1', now = new Date()) =>
  placeOrder(
    store,
    {
      userId,
      region: { country: 'US', language: 'en' },
      lines: [{ id: 1, quantity: 2 }],
      coupon: '',
      customer: { name: 'Emily Johnson', email: 'emily@example.com', phone: '555' },
      address: { line1: '1 Main St', line2: '', city: 'Austin', region: '', postcode: '73301' },
      payment: 'card',
      total: 45,
    },
    now,
  )

const deliver = (store: StoreData, number = 1001) =>
  (['packed', 'shipped', 'delivered'] as const).reduce(
    (current, status) => advanceOrder(current, number, status),
    store,
  )

const save = (store: StoreData) => updateStore(() => store, store)
const review = { rating: 4, comment: 'Lovely', reviewerName: 'Emily', userId: '1' }

beforeEach(() => {
  setSession(session)
  setPreference({ country: undefined, language: undefined })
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
    return json({ products: [product(1), product(2)], total: 2, skip: 0 })
  })
})

describe('reviews', () => {
  it('come only from someone who received the product, once', () => {
    const reviews = (store: StoreData, id = 1) =>
      store.products.find((it) => it.id === id)!.reviews.length
    const placed = place(base())
    expect(reviews(addReview(placed, 1, review))).toBe(1)
    const delivered = deliver(placed)
    expect(reviews(addReview(delivered, 2, review), 2)).toBe(1)
    const added = addReview(delivered, 1, review)
    expect(reviews(added)).toBe(2)
    expect(reviews(addReview(added, 1, review))).toBe(2)
  })

  it('count towards the rating once published', () => {
    const added = addReview(deliver(place(base())), 1, review)
    expect(added.products[0]!.rating).toBe(2)
    const published = moderateReview(added, 1, '1_1', 'approved')
    expect(published.products[0]!.rating).toBe(3)
    expect(moderateReview(published, 1, '1-0', 'rejected').products[0]!.rating).toBe(4)
  })
})

describe('customers', () => {
  it('are blocked from ordering', () => {
    expect(() => place(updateCustomer(base(), '1', { blocked: true }))).toThrow(CustomerBlockedError)
  })

  it('can be erased without losing the accounts', () => {
    const store = eraseCustomer(
      updateCustomer(addReview(deliver(place(base())), 1, review), '1', { note: 'VIP' }),
      '1',
    )
    const text = JSON.stringify([store.orders, store.products, store.customers])
    for (const secret of ['Emily', 'emily@', 'Main St', '555', 'VIP']) expect(text).not.toContain(secret)
    expect(listCustomers(store)[0]).toMatchObject({ name: 'Erased customer', spent: 45 })
  })
})

describe('sales', () => {
  const now = new Date(2027, 0, 31, 12)
  const daysAgo = (days: number) => new Date(2027, 0, 31 - days, 9)

  it('compares a period with the one before', () => {
    let store = place(base(), '1', daysAgo(7))
    store = place(store, '1', daysAgo(6))
    store = place(store, '1', daysAgo(0))
    const report = salesReport(store.orders, 7, now)
    expect(report.totals).toMatchObject({ orders: 2, revenue: 90, average: 45 })
    expect(report.previous.orders).toBe(1)
    expect(report.buckets.map(({ orders }) => orders)).toEqual([1, 0, 0, 0, 0, 0, 1])
    // Leaves out delivery.
    expect(report.products[0]).toMatchObject({ key: '1', count: 4, revenue: 80 })
  })

  it('covers every day once when it groups weeks', () => {
    const { buckets } = salesReport([], 90, now)
    expect(buckets).toHaveLength(13)
    expect([buckets[0]!.from, buckets.at(-1)!.to]).toEqual(['2026-11-03', '2027-01-31'])
    for (let at = 1; at < buckets.length; at++) {
      const gap = Date.parse(buckets[at]!.from) - Date.parse(buckets[at - 1]!.to)
      expect(gap).toBe(24 * 60 * 60 * 1000)
    }
  })

  it('values an order in dollars at its own rate, less refunds', () => {
    const order = { ...place(base()).orders[0]!, total: 930, rate: 93 }
    expect(orderValue(order)).toBe(10)
    const returned = { ...order, return: { status: 'refunded', refund: 465 } } as Order
    expect(orderValue(returned)).toBe(5)
    expect(orderValue({ ...order, status: 'cancelled' })).toBe(0)
  })

  it('picks round axis values', () => {
    expect(axisTicks(930)).toEqual([0, 250, 500, 750, 1000])
    expect(axisTicks(0)).toEqual([0, 1])
  })
})

it('adds and removes sample orders without touching real ones or stock', () => {
  const real = place(base())
  const sampled = withSamples(real)
  const samples = sampled.orders.filter(({ sample }) => sample)
  expect(samples).toHaveLength(240)
  expect(Math.max(...samples.map(({ number }) => number))).toBeLessThan(1001)
  expect(sampled.products).toBe(real.products)
  expect(place(sampled).orders[0]!.number).toBe(1002)
  expect(parseStore(JSON.stringify(sampled))).toEqual(JSON.parse(JSON.stringify(sampled)))
  expect(withoutSamples(sampled)).toEqual(real)
})

describe('activity', () => {
  const edit = (change: object) => (store: StoreData) => ({
    ...store,
    products: store.products.map((it) => (it.id === 1 ? { ...it, ...change } : it)),
  })

  it('says what changed', () => {
    const store = base()
    const describe = (change: (store: StoreData) => StoreData) => describeChange(store, change(store))
    expect(describe(edit({ stock: 3 }))).toBe('Changed product “Product 1”: stock 50 to 3')
    expect(describe(edit({ price: 5, sku: 'X' }))).toBe('Changed product “Product 1”: price, SKU')
    expect(describe((it) => ({ ...it, products: [] }))).toBe('Deleted 2 products')
    expect(describe((it) => ({ ...it, products: it.products.toReversed() }))).toBe(
      'Reordered products',
    )
    const placed = place(store)
    expect(describeChange(placed, advanceOrder(placed, 1001, 'packed'))).toBe(
      'Changed order 1001: packed',
    )
  })

  it('ignores a save that changes nothing', () => {
    const store = base()
    const resaved = edit({ prices: {}, translations: { ar: { title: '' } } })(store)
    expect(withActivity(store, resaved, 'Emily').activity).toEqual([])
  })
})

it('upgrades version 3, giving orders the exchange rate and text account ids', () => {
  const { products, categories, home, homeTranslations, regions, coupons, orders } = place(base())
  const old = {
    version: 3,
    products,
    categories,
    home,
    homeTranslations,
    regions,
    coupons,
    orders: orders.map((order) => ({ ...order, currency: 'INR', userId: 7, rate: undefined })),
  }
  const upgraded = parseStore(JSON.stringify(old))
  expect(upgraded).toMatchObject({ version: 5, customers: {}, activity: [] })
  expect(upgraded.orders[0]).toMatchObject({ rate: 93, userId: '7' })
})

it('upgrades version 4, dropping its staff list', () => {
  const current = place(base())
  const old = {
    ...current,
    version: 4,
    staff: [],
    orders: current.orders.map((order) => ({ ...order, userId: -3 })),
    products: current.products.map((it) => ({
      ...it,
      reviews: it.reviews.map((entry) => ({ ...entry, userId: 7 })),
    })),
    customers: { '-3': { note: 'VIP', blocked: false } },
  }
  const upgraded = parseStore(JSON.stringify(old))
  expect(upgraded).not.toHaveProperty('staff')
  expect(upgraded.orders[0]!.userId).toBe('sample-3')
  expect(upgraded.customers['sample-3']!.note).toBe('VIP')
  expect(upgraded.products[0]!.reviews[0]!.userId).toBe('7')
  expect(() => parseStore(JSON.stringify({ ...old, version: 5 }))).toThrow('order')
})

it('takes a review from the shopper to the product page, and logs it', async () => {
  await save(deliver(place(base())))
  const router = renderApp('/orders/1001')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Write a review: Product 1' }))
  await user.selectOptions(screen.getByLabelText('Rating'), '4')
  await user.type(screen.getByLabelText('Review'), 'Lovely')
  await user.click(screen.getByRole('button', { name: 'Send review' }))
  expect(await screen.findByText('Your review is being checked.')).toBeInTheDocument()

  await act(() => router.navigate('/list/1'))
  expect(await screen.findByText('Old one')).toBeInTheDocument()
  expect(screen.queryByText('Lovely')).not.toBeInTheDocument()

  await act(() => router.navigate('/admin/reviews'))
  await user.click(await screen.findByRole('button', { name: 'Publish' }))
  expect(await screen.findByText('No reviews are waiting.')).toBeInTheDocument()
  await act(() => router.navigate('/list/1'))
  expect(await screen.findByText('Lovely')).toBeInTheDocument()

  await act(() => router.navigate('/admin/activity'))
  const changes = await screen.findByRole('list', { name: 'Changes' })
  expect(changes).toHaveTextContent('Changed product “Product 1”: rating, reviews')
  expect(changes).toHaveTextContent('Emily Johnson')
})

it('has its own login, for the owner only', async () => {
  setSession(null)
  fake.owner = '9'
  fake.accounts.push({ id: '9', email: 'boss@example.com', name: 'Boss', phone: '', verified: true })
  await save(base())
  const router = renderApp('/admin/products')
  const user = userEvent.setup()
  const logIn = async (address: string) => {
    await user.clear(await screen.findByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), address)
    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), `${PASSWORD}{Enter}`)
  }
  await logIn('emily@example.com')
  expect(await screen.findByRole('alert')).toHaveTextContent('for the store, not the admin panel')
  await logIn('boss@example.com')
  expect(await screen.findByRole('heading', { name: 'Products' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/admin/products')

  await user.click(screen.getByRole('button', { name: 'Log out' }))
  expect(await screen.findByRole('heading', { name: 'Admin log in' })).toBeInTheDocument()
  await act(() => router.navigate('/login'))
  await logIn('boss@example.com')
  // The owner may shop too.
  expect(await screen.findByRole('button', { name: 'Log out' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/')
})

it('shows sales, with the same values in a table', async () => {
  await save(place(base()))
  renderApp('/admin/sales?days=7')
  expect(await screen.findByRole('heading', { name: 'Revenue by day' })).toBeInTheDocument()
  const rows = screen.getAllByRole('row', { hidden: true })
  expect(rows).toHaveLength(8)
  expect(rows.at(-1)).toHaveTextContent('$45.001')
  expect(screen.getAllByText('United States').length).toBeGreaterThan(0)
})

it('keeps a wishlist', async () => {
  await save(base())
  const router = renderApp('/list/1')
  const heart = await screen.findAllByRole('button', { name: 'Save Product 1 to wishlist' })
  await userEvent.click(heart[0]!)
  expect(heart[0]).toHaveAttribute('aria-pressed', 'true')
  await act(() => router.navigate('/wishlist'))
  expect(await screen.findByRole('link', { name: 'Product 1' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Save Product 1 to wishlist' }))
  expect(await screen.findByText('Your wishlist is empty')).toBeInTheDocument()
})
