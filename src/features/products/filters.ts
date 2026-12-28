export const SORTS = {
  featured: null,
  'price-asc': { sortBy: 'price', order: 'asc' },
  'price-desc': { sortBy: 'price', order: 'desc' },
  rating: { sortBy: 'rating', order: 'desc' },
  title: { sortBy: 'title', order: 'asc' },
} as const

export type Sort = keyof typeof SORTS

/** Narrows a category or a search. */
export interface Refinements {
  /** Any of these; none means all. */
  brands: string[]
  /** What the shopper pays, in `currency`. */
  min?: number
  max?: number
  currency: string
  /** At least this many stars; zero for any. */
  rating: number
  inStock: boolean
}

export interface CatalogFilters extends Refinements {
  q: string
  category: string
  sort: Sort
}

export const NO_REFINEMENTS: Refinements = {
  brands: [],
  min: undefined,
  max: undefined,
  currency: '',
  rating: 0,
  inStock: false,
}

export const RATINGS = [3, 4, 4.5]

const price = (value: string | null) => {
  const amount = Number(value || NaN)
  return Number.isFinite(amount) && amount >= 0 ? amount : undefined
}

/** The URL is the source of truth for filters, so views can be shared and bookmarked. */
export function readFilters(params: URLSearchParams): CatalogFilters {
  const sort = params.get('sort') ?? ''
  const q = params.get('q')?.trim() ?? ''
  const rating = Number(params.get('rating'))
  let min = price(params.get('min'))
  let max = price(params.get('max'))
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min]
  return {
    q,
    // The API cannot search within a category, so a search always covers everything.
    category: q ? '' : (params.get('category') ?? ''),
    sort: Object.hasOwn(SORTS, sort) ? (sort as Sort) : 'featured',
    brands: [...new Set(params.getAll('brand').filter(Boolean))],
    min,
    max,
    currency: min === undefined && max === undefined ? '' : (params.get('currency') ?? ''),
    rating: RATINGS.includes(rating) ? rating : 0,
    inStock: params.get('stock') === 'in',
  }
}

export function writeFilters(filters: CatalogFilters): URLSearchParams {
  const { q, category, sort, brands, min, max, currency, rating, inStock } = filters
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  else if (category) params.set('category', category)
  if (sort !== 'featured') params.set('sort', sort)
  for (const brand of brands) params.append('brand', brand)
  if (min !== undefined) params.set('min', String(min))
  if (max !== undefined) params.set('max', String(max))
  if (min !== undefined || max !== undefined) params.set('currency', currency)
  if (rating) params.set('rating', String(rating))
  if (inStock) params.set('stock', 'in')
  return params
}

/** Drops prices given in another country's money, as in a link from someone abroad. */
export const inCurrency = (filters: CatalogFilters, currency: string): CatalogFilters =>
  filters.currency === currency
    ? filters
    : { ...filters, min: undefined, max: undefined, currency: '' }

export const countRefinements = ({ brands, min, max, rating, inStock }: Refinements) =>
  brands.length +
  (min !== undefined || max !== undefined ? 1 : 0) +
  (rating ? 1 : 0) +
  (inStock ? 1 : 0)
