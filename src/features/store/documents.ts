import type { CustomerRecord } from '@/features/orders/customers'
import type { Coupon, Order } from '@/features/orders/model'
import type { Review } from '@/features/products/api'
import { reviewStatus } from '@/features/products/reviews'
import type { Regions } from '@/features/region/model'
import type { Site } from '@/features/site/model'
import type { Activity } from './activity'
import type { HomeContent, StoreCategory, StoreData, StoreProduct } from './model'

/**
 * How the store is laid out in the database. Each document is known by its path, such as
 * "products/7". firestore.rules says who may read and write each kind.
 *
 * products    Live products, with their published reviews. A deleted or drafted one leaves
 *             `{ gone: true }` behind, so browsers holding a copy learn that it went.
 * drafts      Products only the owner may see
 * categories  settings/home  settings/regions  settings/site
 * reviews     Shoppers' reviews and hidden ones, with their status
 * orders      counters/orders  coupons
 * customers   Private notes.  blocks: shoppers who may not order
 * activity    The log, which is only ever added to
 */
export type DocumentData = Record<string, unknown>
export type Documents = Map<string, DocumentData>

/** Where each item stands in its list, by path, so moving one need not rewrite the others. */
export type Positions = Map<string, number>

/** Keeps the positions that are still in order, and fits new and moved items between them. */
export function arrange(keys: string[], known: Positions): number[] {
  const result: number[] = []
  let last = -Infinity
  for (const [index, key] of keys.entries()) {
    let position = known.get(key)
    if (position === undefined || position <= last) {
      const next = keys
        .slice(index + 1)
        .map((it) => known.get(it))
        .find((it) => it !== undefined && it > last)
      if (last === -Infinity) position = next === undefined ? 0 : next - 1
      else position = next === undefined ? last + 1 : (last + next) / 2
      // Out of room between two numbers.
      if (position <= last) return keys.map((_, at) => at)
    }
    result.push(position)
    last = position
  }
  return result
}

function omit<T extends object, K extends string>(item: T, ...keys: K[]) {
  const copy = { ...item } as Record<string, unknown>
  for (const key of keys) delete copy[key]
  return copy as Omit<T, K>
}

const quantitiesOf = ({ lines }: Order) =>
  Object.fromEntries(lines.map(({ productId, quantity }) => [String(productId), quantity]))

export function toDocuments(store: StoreData, positions: Positions): Documents {
  const documents: Documents = new Map()
  const addList = <T extends object>(items: T[], path: (item: T) => string, add: typeof put<T>) => {
    const places = arrange(items.map(path), positions)
    items.forEach((item, index) => add(path(item), item, places[index]!))
  }
  const put = <T extends object>(path: string, item: T, position: number) =>
    void documents.set(path, { ...item, position })

  addList(store.products, ({ id }) => `products/${id}`, (path, product, position) => {
    const reviews: Review[] = []
    for (const review of product.reviews) {
      if (review.userId !== undefined || review.status !== undefined) {
        documents.set(`reviews/${review.id}`, { ...review, productId: product.id })
      }
      // Who wrote it stays out of what everyone can read.
      if (reviewStatus(review) === 'approved') {
        reviews.push(omit(review, 'userId', 'status', 'order'))
      }
    }
    const target = product.status === 'draft' ? `drafts/${product.id}` : path
    documents.set(target, { ...product, reviews, position })
  })
  addList(store.categories, ({ slug }) => `categories/${slug}`, put)
  addList(store.coupons, ({ code }) => `coupons/${code}`, put)
  documents.set('settings/home', { home: store.home, translations: store.homeTranslations })
  documents.set('settings/regions', { ...store.regions })
  if (store.site) documents.set('settings/site', { ...store.site })
  for (const order of store.orders) {
    documents.set(`orders/${order.number}`, { ...order, quantities: quantitiesOf(order) })
  }
  if (store.lastOrder !== undefined) {
    documents.set('counters/orders', { last: store.lastOrder })
  }
  for (const [id, { note, blocked }] of Object.entries(store.customers)) {
    if (note) documents.set(`customers/${id}`, { note })
    if (blocked) documents.set(`blocks/${id}`, { blocked })
  }
  for (const { id, ...entry } of store.activity) {
    documents.set(`activity/${id}`, entry)
  }
  return documents
}

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position

/** The store that these documents describe, or null when it has not been set up. */
export function fromDocuments(
  documents: Documents,
): { store: StoreData; positions: Positions } | null {
  const settings = documents.get('settings/home')
  const regions = documents.get('settings/regions')
  const site = documents.get('settings/site') as Site | undefined
  if (!settings || !regions) return null

  const groups = new Map<string, [id: string, data: DocumentData][]>()
  for (const [path, data] of documents) {
    const [kind, id] = path.split('/') as [string, string]
    const group = groups.get(kind)
    if (group) group.push([id, data])
    else groups.set(kind, [[id, data]])
  }
  const all = <T>(kind: string) => (groups.get(kind) ?? []).map(([, data]) => data as T)

  const positions: Positions = new Map()
  const inOrder = <T extends object>(kind: string, items: T[], id: (item: T) => string | number) =>
    (items as (T & { position: number })[]).toSorted(byPosition).map((item) => {
      positions.set(`${kind}/${id(item)}`, item.position)
      return omit(item, 'position', 'lastOrder') as unknown as T
    })

  const reviews = new Map<number, Review[]>()
  for (const { productId, ...review } of all<Review & { productId: number }>('reviews')) {
    reviews.set(productId, [...(reviews.get(productId) ?? []), review])
  }
  const products = [
    ...all<StoreProduct & { gone?: true }>('products').filter(({ gone }) => !gone),
    ...all<StoreProduct>('drafts'),
  ].map((product) => {
    const known = reviews.get(product.id)
    if (!known) return product
    const published = new Set(product.reviews.map(({ id }) => id))
    return {
      ...product,
      reviews: [
        ...product.reviews.map((review) => known.find(({ id }) => id === review.id) ?? review),
        ...known.filter(({ id }) => !published.has(id)),
      ],
    }
  })

  const customers: Record<string, CustomerRecord> = {}
  for (const [id, { note }] of groups.get('customers') ?? []) {
    customers[id] = { note: note as string, blocked: false }
  }
  for (const [id] of groups.get('blocks') ?? []) {
    customers[id] = { note: customers[id]?.note ?? '', blocked: true }
  }

  return {
    positions,
    store: {
      version: 5,
      products: inOrder('products', products, ({ id }) => id),
      categories: inOrder('categories', all<StoreCategory & { gone?: true }>('categories').filter(({ gone }) => !gone), ({ slug }) => slug),
      home: settings.home as HomeContent,
      homeTranslations: settings.translations as StoreData['homeTranslations'],
      ...(site && { site }),
      regions: regions as unknown as Regions,
      orders: all<Order>('orders')
        .map((order) => omit(order, 'quantities') as Order)
        .toSorted((a, b) => b.placedAt.localeCompare(a.placedAt) || b.number - a.number),
      lastOrder: (documents.get('counters/orders')?.last as number | undefined) ?? 1000,
      coupons: inOrder('coupons', all<Coupon>('coupons'), ({ code }) => code),
      customers,
      activity: (groups.get('activity') ?? [])
        .map(([id, data]) => ({ ...(data as unknown as Activity), id }))
        .toSorted((a, b) => b.at.localeCompare(a.at)),
    },
  }
}

/** The same text for the same content, whatever the order of its keys. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_, inner: unknown) =>
    typeof inner === 'object' && inner !== null && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).toSorted(([a], [b]) => (a < b ? -1 : 1)))
      : inner,
  )

/** What to write to get from one state to the other. Null deletes. */
export function compareDocuments(before: Documents, after: Documents) {
  const changes = new Map<string, DocumentData | null>()
  for (const [path, data] of after) {
    const old = before.get(path)
    if (!old || canonical(old) !== canonical(data)) changes.set(path, data)
  }
  for (const path of before.keys()) {
    if (after.has(path) || path.startsWith('activity/')) continue
    // Everyone keeps a copy of these, so say that they went.
    const shared = path.startsWith('products/') || path.startsWith('categories/')
    changes.set(path, shared ? { gone: true } : null)
  }

  // The rules let a shopper change stock and coupon counts only as part of their order.
  const orders = [...changes.keys()].filter((path) => path.startsWith('orders/'))
  if (orders.length === 1) {
    const lastOrder = Number(orders[0]!.split('/')[1])
    for (const [path, data] of changes) {
      if (data && !data.gone && /^(products|drafts|coupons)\//.test(path)) {
        changes.set(path, { ...data, lastOrder })
      }
    }
  }
  return changes
}
