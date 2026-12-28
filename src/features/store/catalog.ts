import type { CatalogFilters, Sort } from '@/features/products/filters'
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

/** The saved catalogue's answer to a list request, in the API's shape. */
export function listProducts(
  store: StoreData,
  { q, category, sort }: CatalogFilters,
  region: RegionKey,
  skip: number,
  limit: number,
) {
  let products = productsFor(store, region)
  if (q) products = searchProducts(products, q)
  else if (category) products = products.filter((product) => product.category === category)

  products = sortProducts(store, products, sort, region)
  return { products: products.slice(skip, skip + limit), total: products.length, skip }
}

/** The chosen items that still exist, in the chosen order; the automatic ones if none do. */
export function pickOr<T, K>(chosen: K[], items: T[], key: (item: T) => K, automatic: T[]): T[] {
  const byKey = new Map(items.map((item) => [key(item), item]))
  const picked = chosen.flatMap((id) => byKey.get(id) ?? [])
  return picked.length > 0 ? picked : automatic
}
