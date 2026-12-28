import { expect, it } from 'vitest'
import type { Product } from '@/features/products/api'
import { arrange, compareDocuments, fromDocuments, toDocuments } from './documents'
import { DEFAULT_SITE } from '@/features/site/model'
import { catalogueOf, createStore, type StoreData } from './model'

const product = (id: number) =>
  ({
    id,
    title: `Product ${id}`,
    category: 'beauty',
    stock: 5,
    reviews: [{ rating: 4, comment: 'Good', date: '2025-01-01T00:00:00Z', reviewerName: 'Zed' }],
  }) as unknown as Product

const setUp = () => {
  const store = { ...createStore([1, 2, 3].map(product), ['beauty', 'laptops']), lastOrder: 1000 }
  const documents = toDocuments(store, new Map())
  return { store, documents, positions: fromDocuments(documents)!.positions }
}
const changesOf = (change: (store: StoreData) => StoreData) => {
  const { store, positions, documents } = setUp()
  return compareDocuments(documents, toDocuments(change(store), positions))
}

it('comes back the same', () => {
  const { store, documents } = setUp()
  expect(fromDocuments(documents)!.store).toEqual(store)
  expect(changesOf((it) => structuredClone(it)).size).toBe(0)
  expect(fromDocuments(new Map())).toBeNull()
})

it('keeps the branding in its own document, which a reset leaves alone', () => {
  const changes = changesOf((store) => ({ ...store, site: DEFAULT_SITE }))
  expect([...changes.keys()]).toEqual(['settings/site'])
  const { store } = setUp()
  const documents = toDocuments({ ...store, site: DEFAULT_SITE }, new Map())
  expect(fromDocuments(documents)!.store.site).toEqual(DEFAULT_SITE)
  expect({ ...store, site: DEFAULT_SITE, ...catalogueOf(store) }.site).toBe(DEFAULT_SITE)
})

it('writes only what differs', () => {
  const changes = changesOf((store) => ({
    ...store,
    products: store.products.map((it) => (it.id === 2 ? { ...it, stock: 1 } : it)),
  }))
  expect([...changes.keys()]).toEqual(['products/2'])
})

it('places new and moved items without rewriting the rest', () => {
  const known = new Map([['a', 0], ['b', 1], ['c', 2]])
  expect(arrange(['new', 'a', 'b', 'c'], known)).toEqual([-1, 0, 1, 2])
  expect(arrange(['a', 'new', 'b', 'c'], known)).toEqual([0, 0.5, 1, 2])
  expect(arrange(['b', 'c', 'a'], known)).toEqual([1, 2, 3])
  expect(arrange(['c', 'a', 'b'], known)).toEqual([2, 3, 4])
})

it('moves a drafted product out of what everyone can read', () => {
  const changes = changesOf((store) => ({
    ...store,
    products: store.products.map((it) => (it.id === 1 ? { ...it, status: 'draft' } : it)),
  }))
  expect(changes.get('products/1')).toEqual({ gone: true })
  expect(changes.get('drafts/1')).toMatchObject({ title: 'Product 1' })
})

it('keeps hidden reviews, and who wrote one, out of what everyone can read', () => {
  const base = { rating: 5, comment: 'x', date: '2026-01-01T00:00:00Z', reviewerName: 'Ann' }
  const { store } = setUp()
  store.products[0]!.reviews.push(
    { ...base, id: '1_ann', userId: 'ann', order: 1001, status: 'approved' },
    { ...base, id: '1_bob', userId: 'bob', order: 1002, status: 'pending' },
  )
  const documents = toDocuments(store, new Map())
  expect(documents.get('products/1')!.reviews).toEqual([
    store.products[0]!.reviews[0],
    { ...base, id: '1_ann' },
  ])
  expect(documents.get('reviews/1_bob')).toMatchObject({ status: 'pending', productId: 1 })
  expect(fromDocuments(documents)!.store).toEqual(store)
})

it('never deletes from the log', () => {
  const { store, positions } = setUp()
  const entry = { id: 'x', at: '2026-01-01T00:00:00Z', by: 'Ann', text: 'Did it' }
  const before = toDocuments({ ...store, activity: [entry] }, positions)
  expect(compareDocuments(before, toDocuments(store, positions)).size).toBe(0)
})
