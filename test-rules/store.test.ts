// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { setCoupon } from '@/features/orders/cart'
import {
  advanceOrder,
  cancelOrder,
  CartChangedError,
  CustomerBlockedError,
  decideReturn,
  placeOrder,
  refundReturn,
  requestReturn,
} from '@/features/orders/changes'
import { updateCustomer } from '@/features/orders/customers'
import type { Coupon } from '@/features/orders/model'
import { withoutSamples, withSamples } from '@/features/orders/samples'
import type { Product } from '@/features/products/api'
import { addReview, moderateReview } from '@/features/products/reviews'
import { DEFAULT_SITE } from '@/features/site/model'
import { withActivity } from '@/features/store/activity'
import { readCatalogue, readStore, updateStore } from '@/features/store/db'
import { toDocuments } from '@/features/store/documents'
import { createStore, type StoreData } from '@/features/store/model'
import { getSession } from '@/lib/session'
import { loadPersonal, logIn, logOut, savePersonal, startSession } from '@/lib/firebase'

/** The app's own storage code, against the local Firebase and the real rules. */
let env: RulesTestEnvironment

const product = (id: number, stock = 50) =>
  ({
    id,
    title: `Product ${id}`,
    category: 'beauty',
    price: 20,
    discountPercentage: 0,
    rating: 4,
    stock,
    sku: `SKU-${id}`,
    minimumOrderQuantity: 1,
    reviews: [{ rating: 4, comment: 'Good', date: '2025-01-01T00:00:00Z', reviewerName: 'Zed' }],
  }) as unknown as Product

const coupon: Coupon = {
  code: 'SAVE10', kind: 'percent', value: 10, minSpend: 0, countries: [], startsOn: '',
  endsOn: '', limit: 1, enabled: true,
}
const initial = () => ({
  ...createStore([...Array.from({ length: 14 }, (_, at) => product(at + 1)), product(15, 1)], ['beauty']),
  coupons: [coupon],
  lastOrder: 1000,
})

const PEOPLE = { ann: null, bob: null, owner: 'owner' }
const signIn = (id: string) =>
  logIn(`${id}@example.com`, 'testing123', id === 'owner' ? 'admin' : 'store')

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-store',
    firestore: { host: '127.0.0.1', port: 8181, rules: readFileSync('firestore.rules', 'utf8') },
  })
  for (const id of Object.keys(PEOPLE)) {
    await fetch(
      'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-store/accounts',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
        body: JSON.stringify({ localId: id, email: `${id}@example.com`, password: 'testing123' }),
      },
    )
  }
  await startSession()
})
beforeEach(async () => {
  await logOut()
  setCoupon('')
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    const batch = writeBatch(db)
    for (const [path, data] of toDocuments(initial(), new Map())) {
      const clean = JSON.parse(JSON.stringify(data)) as object
      batch.set(doc(db, path), { ...clean, updatedAt: serverTimestamp() })
    }
    for (const [id, role] of Object.entries(PEOPLE)) if (role) batch.set(doc(db, 'staff', id), { role })
    await batch.commit()
  })
})
afterAll(() => env.cleanup())

const change = (edit: (store: StoreData) => StoreData) => updateStore(edit, initial())
const order =
  (userId: string, lines = [{ id: 1, quantity: 2 }], code = '', total?: number) =>
  (store: StoreData) => {
    const goods = lines.reduce((sum, { quantity }) => sum + quantity * 20, 0) * (code ? 0.9 : 1)
    return placeOrder(store, {
      userId,
      region: { country: 'US', language: 'en' },
      lines,
      coupon: code,
      customer: { name: userId, email: `${userId}@example.com`, phone: '1' },
      address: { line1: '1 Main St', line2: '', city: 'Austin', region: '', postcode: '1' },
      payment: 'card',
      total: total ?? goods + (goods >= 50 ? 0 : 5),
    })
  }
const stock = async (id = 1) => (await readCatalogue())!.products.find((it) => it.id === id)?.stock
const as = (id: string) => env.authenticatedContext(id, { email: `${id}@example.com` }).firestore()

it('takes an order from a shopper, and gives the stock and coupon back on cancelling', async () => {
  await signIn('ann')
  setCoupon('SAVE10')
  const placed = await change(order('ann', [{ id: 1, quantity: 2 }], 'SAVE10'))
  expect(placed.orders[0]).toMatchObject({ number: 1001, userId: 'ann', total: 41 })
  expect(placed.coupons[0]!.used).toBe(1)
  expect(await stock()).toBe(48)

  await signIn('bob')
  expect((await readStore())!.orders).toEqual([])
  setCoupon('SAVE10')
  await expect(change(order('bob', [{ id: 1, quantity: 2 }], 'SAVE10'))).rejects.toThrow(CartChangedError)
  expect((await change(order('bob'))).orders.map(({ number }) => number)).toEqual([1002])

  await signIn('ann')
  setCoupon('')
  const cancelled = await change((store) => cancelOrder(store, 1001, ['placed']))
  expect(cancelled.orders[0]!.status).toBe('cancelled')
  expect(cancelled.coupons[0]!.used).toBe(0)
  expect(await stock()).toBe(48)
})

it('sells the last one only once, and takes orders of many products', async () => {
  await signIn('ann')
  const last = order('ann', [{ id: 15, quantity: 1 }])
  const results = await Promise.allSettled([change(last), change(last)])
  expect(results.map(({ status }) => status).toSorted()).toEqual(['fulfilled', 'rejected'])
  expect(await stock(15)).toBe(0)

  const many = Array.from({ length: 14 }, (_, at) => ({ id: at + 1, quantity: 1 }))
  expect((await change(order('ann', many))).orders[0]!.lines).toHaveLength(14)
})

it('follows an order through delivery, a review and a return', async () => {
  await signIn('ann')
  await change(order('ann'))
  await signIn('owner')
  for (const status of ['packed', 'shipped', 'delivered'] as const) {
    await change((store) => withActivity(store, advanceOrder(store, 1001, status), 'Sam'))
  }
  await signIn('ann')
  const review = { rating: 5, comment: 'Lovely', reviewerName: 'Ann', userId: 'ann' }
  const reviewed = await change((store) => addReview(store, 1, review))
  expect(reviewed.products[0]!.reviews.at(-1)).toMatchObject({ status: 'pending' })
  await change((store) => requestReturn(store, 1001, [{ productId: 1, quantity: 1 }], 'Too big'))

  await signIn('bob')
  expect((await readStore())!.products[0]!.reviews).toHaveLength(1)

  await signIn('owner')
  await change((store) => moderateReview(store, 1, '1_ann', 'approved'))
  await signIn('owner')
  await change((store) => decideReturn(store, 1001, 'approved'))
  await change((store) => refundReturn(store, 1001, true))
  expect(await stock()).toBe(49)

  await logOut()
  const shown = (await readCatalogue())!.products[0]!
  expect(shown.reviews.at(-1)).toMatchObject({ comment: 'Lovely' })
  expect(shown.reviews.at(-1)).not.toHaveProperty('userId')
  await signIn('owner')
  expect((await readStore())!.activity.map(({ text }) => text)).toContain('Changed order 1001: delivered')
})

it('refuses orders from a blocked shopper', async () => {
  await signIn('owner')
  await change((store) => updateCustomer(store, 'ann', { blocked: true, note: 'Private' }))
  await signIn('ann')
  await expect(change(order('ann'))).rejects.toThrow(CustomerBlockedError)
  expect((await readStore())!.customers).toEqual({ ann: { note: '', blocked: true } })
})

it('lets only the owner change the catalogue, who may shop too', async () => {
  const reprice = (store: StoreData) => ({
    ...store,
    products: store.products.map((it) => (it.id === 1 ? { ...it, price: 1 } : it)),
    regions: { ...store.regions, languages: ['en' as const] },
  })
  await signIn('ann')
  await expect(change(reprice)).rejects.toMatchObject({ code: 'permission-denied' })
  await signIn('owner')
  expect((await change(reprice)).products[1]!.price).toBe(20)
  const { orders } = await change(order('owner', [{ id: 2, quantity: 2 }]))
  expect(orders.some(({ userId }) => userId === 'owner')).toBe(true)
})

it('lets only the owner change the branding and pages, and everyone see them', async () => {
  const rename = (store: StoreData) => ({ ...store, site: { ...DEFAULT_SITE, name: 'Lotus' } })
  await signIn('ann')
  await expect(change(rename)).rejects.toMatchObject({ code: 'permission-denied' })
  await signIn('owner')
  await change(rename)
  await logOut()
  expect((await readCatalogue())!.site!.name).toBe('Lotus')
})

it('lets only the owner into the admin panel, and everyone into the store', async () => {
  await expect(logIn('ann@example.com', 'testing123', 'admin')).rejects.toMatchObject({
    problem: 'notOwner',
  })
  expect(getSession()).toBeNull()
  await logIn('owner@example.com', 'testing123', 'store')
  expect(getSession()?.user.id).toBe('owner')
})

it('hides drafted and deleted products from shoppers', async () => {
  await signIn('owner')
  await change((store) => ({
    ...store,
    products: store.products
      .filter(({ id }) => id !== 2)
      .map((it) => (it.id === 1 ? { ...it, status: 'draft' as const } : it)),
  }))
  await signIn('ann')
  const ids = (await readStore())!.products.map(({ id }) => id)
  expect(ids).not.toContain(1)
  expect(ids).not.toContain(2)
  await assertFails(getDoc(doc(as('ann'), 'drafts/1')))
  await signIn('owner')
  const back = await change((store) => ({
    ...store,
    products: store.products.map((it) => ({ ...it, status: 'active' as const })),
  }))
  expect(back.products[0]).toMatchObject({ id: 1, status: 'active' })
})

it('adds and removes sample orders in bulk, for owners', async () => {
  await signIn('owner')
  expect((await change(withSamples)).orders).toHaveLength(240)
  expect((await change(withoutSamples)).orders).toHaveLength(0)
}, 20_000)

it('keeps carts and wishlists private', async () => {
  await signIn('ann')
  await savePersonal('carts', 'ann', { lines: [{ id: 1, quantity: 2 }], coupon: '' })
  await savePersonal('wishlists', 'ann', { ids: [1] })
  await savePersonal('preferences', 'ann', { country: 'IN', language: undefined })
  expect(await loadPersonal('carts', 'ann')).toMatchObject({ lines: [{ id: 1, quantity: 2 }] })
  await signIn('owner')
  await expect(loadPersonal('carts', 'ann')).rejects.toMatchObject({ code: 'permission-denied' })
  await expect(savePersonal('wishlists', 'ann', { ids: [] })).rejects.toMatchObject({ code: 'permission-denied' })
})

it('refuses a shopper who goes around the app', async () => {
  await signIn('ann')
  await change(order('ann'))
  const updatedAt = serverTimestamp()
  const ann = as('ann')
  const bob = as('bob')

  // Other people's orders, and the state of one's own.
  await assertFails(getDoc(doc(bob, 'orders/1001')))
  await assertFails(updateDoc(doc(bob, 'orders/1001'), { status: 'cancelled', updatedAt }))
  await assertFails(updateDoc(doc(ann, 'orders/1001'), { status: 'delivered', updatedAt }))
  await assertFails(updateDoc(doc(ann, 'orders/1001'), { total: 1, updatedAt }))

  // Stock and coupons without an order, or by naming an old one.
  await assertFails(updateDoc(doc(ann, 'products/1'), { stock: 0, updatedAt }))
  await assertFails(updateDoc(doc(ann, 'products/1'), { stock: 46, lastOrder: 1001, updatedAt }))
  await assertFails(updateDoc(doc(ann, 'products/1'), { stock: 46, lastOrder: 1002, updatedAt }))
  await assertFails(updateDoc(doc(ann, 'coupons/SAVE10'), { used: 0, lastOrder: 1001, updatedAt }))
  await assertFails(updateDoc(doc(ann, 'counters/orders'), { last: 5000, updatedAt }))

  // A copied order: without its number, for someone else, already paid back, or as a sample.
  const { data } = await getDoc(doc(ann, 'orders/1001')).then((it) => ({ data: it.data()! }))
  const next = { ...data, number: 1002, updatedAt }
  const attempt = (change: object, count = true) => {
    const batch = writeBatch(ann)
    batch.set(doc(ann, 'orders/1002'), { ...next, ...change })
    if (count) batch.set(doc(ann, 'counters/orders'), { last: 1002, updatedAt })
    return batch.commit()
  }
  await assertFails(attempt({}, false))
  await assertFails(attempt({ userId: 'bob' }))
  await assertFails(attempt({ status: 'delivered' }))
  await assertFails(attempt({ total: -5 }))
  await assertFails(attempt({ sample: true }))
  // Taking more stock than was ordered.
  const batch = writeBatch(ann)
  batch.set(doc(ann, 'orders/1002'), next)
  batch.set(doc(ann, 'counters/orders'), { last: 1002, updatedAt })
  batch.update(doc(ann, 'products/1'), { stock: 40, lastOrder: 1002, updatedAt })
  await assertFails(batch.commit())
  await assertSucceeds(attempt({}))

  // Cancelling once is allowed; taking stock back twice is not.
  await change((store) => cancelOrder(store, 1001, ['placed']))
  await assertFails(updateDoc(doc(ann, 'products/1'), { stock: 52, lastOrder: 1001, updatedAt }))

  // A review of something never delivered, and one published by its writer.
  const review = {
    id: '3_ann', productId: 3, userId: 'ann', order: 1001, status: 'pending', rating: 5,
    comment: 'x', reviewerName: 'Ann', date: '2026-01-01', updatedAt,
  }
  await assertFails(setDoc(doc(ann, 'reviews/3_ann'), review))
  await assertFails(setDoc(doc(ann, 'reviews/1_ann'), { ...review, id: '1_ann', productId: 1, status: 'approved' }))
  await assertFails(setDoc(doc(ann, 'settings/home'), { updatedAt }))
  await assertFails(setDoc(doc(ann, 'activity/x'), { at: '', by: '', text: '', updatedAt }))
})
