import type { CatalogFilters, Refinements, Sort } from '@/features/products/filters'
import { localizeProduct } from '@/features/region/localize'
import { findCountry, quote, type RegionKey } from '@/features/region/model'
import type { StoreData, StoreProduct } from './model'

/** Orders products by the price the shopper sees, which a country may set for itself. */
function sortProducts(store: StoreData, products: StoreProduct[], sort: Sort, region: RegionKey) {
  if (sort === 'featured') return products
  if (sort === 'rating') return products.toSorted((a, b) => b.rating - a.rating)
  if (sort === 'title') {
    return products.toSorted((a, b) => a.title.localeCompare(b.title, region.language))
  }
  const country = findCountry(store.regions, region.country)
  const sale = new Map(products.map((it) => [it.id, quote(it, country, store.regions).sale]))
  const sign = sort === 'price-asc' ? 1 : -1
  return products.toSorted((a, b) => sign * (sale.get(a.id)! - sale.get(b.id)!))
}

/** What shoppers may see anywhere: live products in visible categories. */
export function visibleProducts({ products, categories }: StoreData) {
  const visible = new Set(categories.filter((it) => it.visible).map(({ slug }) => slug))
  return products.filter(({ status, category }) => status === 'active' && visible.has(category))
}

/** What shoppers in one country see, in their language. */
export const productsFor = (store: StoreData, { country, language }: RegionKey) =>
  visibleProducts(store)
    .filter(({ unavailableIn }) => !unavailableIn?.includes(country))
    .map((product) => localizeProduct(product, language))

export function searchProducts(products: StoreProduct[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  return products.filter(({ title, brand = '', category, sku, description, translations }) => {
    const translated = Object.values(translations ?? {}).flatMap((it) => [it.title, it.description])
    const text = [title, brand, category, sku, description, ...translated].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

/** A category or a search, before it is narrowed further. */
function inScope(store: StoreData, { q, category }: Scope, region: RegionKey) {
  const products = productsFor(store, region)
  if (q) return searchProducts(products, q)
  return category ? products.filter((product) => product.category === category) : products
}
export type Scope = Pick<CatalogFilters, 'q' | 'category'>

function refine(
  store: StoreData,
  products: StoreProduct[],
  { brands, min = 0, max = Infinity, rating, inStock }: Refinements,
  region: RegionKey,
) {
  const country = findCountry(store.regions, region.country)
  const priced = min > 0 || max < Infinity
  return products.filter((product) => {
    if (brands.length > 0 && !brands.includes(product.brand ?? '')) return false
    if (product.rating < rating || (inStock && product.stock < 1)) return false
    if (!priced) return true
    const { sale } = quote(product, country, store.regions)
    return sale >= min && sale <= max
  })
}

/** The saved catalogue's answer to a list request, in the API's shape. */
export function listProducts(
  store: StoreData,
  filters: CatalogFilters,
  region: RegionKey,
  skip: number,
  limit: number,
) {
  const found = refine(store, inScope(store, filters, region), filters, region)
  const products = sortProducts(store, found, filters.sort, region)
  return { products: products.slice(skip, skip + limit), total: products.length, skip }
}

/** The brands in a category or a search, with how many products each has. */
export function brandsIn(store: StoreData, scope: Scope, region: RegionKey) {
  const counts = new Map<string, number>()
  for (const { brand } of inScope(store, scope, region)) {
    if (brand) counts.set(brand, (counts.get(brand) ?? 0) + 1)
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .toSorted((a, b) => a.name.localeCompare(b.name))
}

/** The chosen items that still exist, in the chosen order; the automatic ones if none do. */
export function pickOr<T, K>(chosen: K[], items: T[], key: (item: T) => K, automatic: T[]): T[] {
  const byKey = new Map(items.map((item) => [key(item), item]))
  const picked = chosen.flatMap((id) => byKey.get(id) ?? [])
  return picked.length > 0 ? picked : automatic
}
