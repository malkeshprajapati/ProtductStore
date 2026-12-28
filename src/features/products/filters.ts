export const SORTS = {
  featured: null,
  'price-asc': { sortBy: 'price', order: 'asc' },
  'price-desc': { sortBy: 'price', order: 'desc' },
  rating: { sortBy: 'rating', order: 'desc' },
  title: { sortBy: 'title', order: 'asc' },
} as const

export type Sort = keyof typeof SORTS

export interface CatalogFilters {
  q: string
  category: string
  sort: Sort
}

/** The URL is the source of truth for filters, so views can be shared and bookmarked. */
export function readFilters(params: URLSearchParams): CatalogFilters {
  const sort = params.get('sort') ?? ''
  const q = params.get('q')?.trim() ?? ''
  return {
    q,
    // The API cannot search within a category, so a search always covers everything.
    category: q ? '' : (params.get('category') ?? ''),
    sort: Object.hasOwn(SORTS, sort) ? (sort as Sort) : 'featured',
  }
}

export function writeFilters({ q, category, sort }: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  else if (category) params.set('category', category)
  if (sort !== 'featured') params.set('sort', sort)
  return params
}
