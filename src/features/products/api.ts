import { infiniteQueryOptions, keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { localizeCategory, localizeHome, localizeProduct } from '@/features/region/localize'
import type { RegionKey } from '@/features/region/model'
import { useRegion } from '@/features/region/useRegion'
import { brandsIn, listProducts, productsFor, visibleProducts, type Scope } from '@/features/store/catalog'
import { readCatalogue } from '@/features/store/db'
import { availability, DEFAULT_HOME } from '@/features/store/model'
import { ApiError, request } from '@/lib/api-client'
import { categoryLabel } from './categories'
import { publishedReviews, type ReviewStatus } from './reviews'
import { NO_REFINEMENTS, SORTS, type CatalogFilters } from './filters'

export interface ProductSummary {
  id: number
  title: string
  category: string
  /** Missing on many products. */
  brand?: string
  price: number
  discountPercentage: number
  rating: number
  thumbnail: string
  /** Prices set for particular countries, in their currency. */
  prices?: Record<string, number>
}

export interface Review {
  rating: number
  comment: string
  date: string
  reviewerName: string
  /** Missing on reviews that came with the catalogue. */
  status?: ReviewStatus
  userId?: string
  id?: string
  /** The number of the order that let them review it. */
  order?: number
}

export interface Product extends ProductSummary {
  description: string
  stock: number
  sku: string
  weight: number
  dimensions: { width: number; height: number; depth: number }
  warrantyInformation: string
  shippingInformation: string
  availabilityStatus: string
  returnPolicy: string
  /** Comes with the demo catalogue, where it is random. The store does not apply it. */
  minimumOrderQuantity: number
  reviews: Review[]
  images: string[]
  meta: { qrCode: string }
}

export interface Category {
  slug: string
  name: string
}

interface ProductPage {
  products: ProductSummary[]
  total: number
  skip: number
}

const PAGE_SIZE = 24
const SUMMARY_FIELDS = 'title,category,brand,price,discountPercentage,rating,thumbnail'

export function catalogPath({ q, category, sort }: CatalogFilters, skip: number) {
  const params = new URLSearchParams({
    limit: String(PAGE_SIZE),
    skip: String(skip),
    select: SUMMARY_FIELDS,
  })
  const order = SORTS[sort]
  if (order) {
    params.set('sortBy', order.sortBy)
    params.set('order', order.order)
  }

  let path = 'products'
  if (q) {
    path = 'products/search'
    params.set('q', q)
  } else if (category) {
    path = `products/category/${encodeURIComponent(category)}`
  }
  return `${path}?${params}`
}

// Each query answers from the store's own catalogue, or from the API until it has been set up.

async function fetchList(
  filters: CatalogFilters,
  region: RegionKey,
  skip: number,
  signal: AbortSignal,
) {
  const store = await readCatalogue()
  return store
    ? (listProducts(store, filters, region, skip, PAGE_SIZE) as ProductPage)
    : request<ProductPage>(catalogPath(filters, skip), { signal })
}

export const catalogQuery = (filters: CatalogFilters, region: RegionKey) =>
  infiniteQueryOptions({
    queryKey: ['products', 'list', filters, region],
    queryFn: ({ pageParam, signal }) => fetchList(filters, region, pageParam, signal),
    initialPageParam: 0,
    // Keeps the last result on screen when the filters or the language change.
    placeholderData: keepPreviousData,
    getNextPageParam: ({ skip, products, total }) => {
      const next = skip + products.length
      return products.length > 0 && next < total ? next : undefined
    },
  })

/** The brands to filter by, or null while there is only the API, which cannot filter. */
export const brandsQuery = ({ q, category }: Scope, region: RegionKey) =>
  queryOptions({
    queryKey: ['products', 'brands', q, category, region],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const store = await readCatalogue()
      return store && brandsIn(store, { q, category }, region)
    },
  })

/** Enough of the catalogue to merchandise the home page: hero, category tiles and deals. */
export const showcaseQuery = (region: RegionKey) =>
  queryOptions({
    queryKey: ['products', 'showcase', region],
    queryFn: async ({ signal }): Promise<ProductSummary[]> => {
      const store = await readCatalogue()
      if (store) return productsFor(store, region)
      const path = `products?limit=200&select=${SUMMARY_FIELDS}`
      return (await request<ProductPage>(path, { signal })).products
    },
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
  })

/** The best-rated products of a category. */
export const relatedQuery = (category: string, region: RegionKey) =>
  queryOptions({
    queryKey: ['products', 'related', category, region],
    queryFn: ({ signal }) => 
      fetchList({ ...NO_REFINEMENTS, q: '', category, sort: 'rating' }, region, 0, signal),
    select: ({ products }) => products,
  })

/** The message of the 404 for a product that other countries do sell. */
export const NOT_SOLD_HERE = 'Not sold in this country'

export const productQuery = (id: string, region: RegionKey) =>
  queryOptions({
    queryKey: ['products', 'detail', id, region],
    queryFn: async ({ signal }): Promise<Product> => {
      const store = await readCatalogue()
      if (!store) return request<Product>(`products/${encodeURIComponent(id)}`, { signal })
      const product = visibleProducts(store).find((it) => String(it.id) === id)
      if (!product) throw new ApiError(404, 'Product not found')
      if (product.unavailableIn?.includes(region.country)) throw new ApiError(404, NOT_SOLD_HERE)
      return {
        ...localizeProduct(product, region.language),
        reviews: publishedReviews(product.reviews),
        availabilityStatus: availability(product.stock),
      }
    },
  })

export const categoriesQuery = ({ language }: RegionKey) =>
  queryOptions({
    queryKey: ['products', 'categories', language],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }): Promise<Category[]> => {
      const store = await readCatalogue()
      const categories = store
        ? store.categories.filter(({ visible }) => visible)
        : (await request<Category[]>('products/categories', { signal })).map(({ slug }) => ({
            slug,
            name: categoryLabel(slug),
          }))
      return categories.map((category) => localizeCategory(category, language))
    },
    staleTime: Infinity,
  })

/** Looks up a category's display name. */
export function useCategoryName() {
  const { data: categories = [] } = useQuery(categoriesQuery(useRegion().key))
  return (slug: string) =>
    categories.find((category) => category.slug === slug)?.name ?? categoryLabel(slug)
}

export const homeQuery = ({ language }: RegionKey) =>
  queryOptions({
    queryKey: ['products', 'home', language],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const store = await readCatalogue()
      return localizeHome(store?.home ?? DEFAULT_HOME, store?.homeTranslations ?? {}, language)
    },
    staleTime: Infinity,
  })
