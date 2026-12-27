import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { request } from '@/lib/api-client'
import { SORTS, type CatalogFilters } from './filters'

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
}

export interface Review {
  rating: number
  comment: string
  date: string
  reviewerName: string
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
  const order = SORTS[sort].params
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

export const catalogQuery = (filters: CatalogFilters) =>
  infiniteQueryOptions({
    queryKey: ['products', 'list', filters],
    queryFn: ({ pageParam, signal }) =>
      request<ProductPage>(catalogPath(filters, pageParam), { signal }),
    initialPageParam: 0,
    getNextPageParam: ({ skip, products, total }) => {
      const next = skip + products.length
      return products.length > 0 && next < total ? next : undefined
    },
  })

/** Enough of the catalogue to merchandise the home page: hero, category tiles and deals. */
export const showcaseQuery = queryOptions({
  queryKey: ['products', 'showcase'],
  queryFn: ({ signal }) =>
    request<ProductPage>(`products?limit=200&select=${SUMMARY_FIELDS}`, { signal }),
  select: ({ products }) => products,
  staleTime: 10 * 60_000,
})

/** The best-rated products of a category. */
export const relatedQuery = (category: string) =>
  queryOptions({
    queryKey: ['products', 'related', category],
    queryFn: ({ signal }) =>
      request<ProductPage>(catalogPath({ q: '', category, sort: 'rating' }, 0), { signal }),
    select: ({ products }) => products,
  })

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ['products', 'detail', id],
    queryFn: ({ signal }) =>
      request<Product>(`products/${encodeURIComponent(id)}`, { signal }),
  })

export const categoriesQuery = queryOptions({
  queryKey: ['products', 'categories'],
  queryFn: ({ signal }) => request<Category[]>('products/categories', { signal }),
  staleTime: Infinity,
})
