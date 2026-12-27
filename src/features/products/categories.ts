/** Display name for a category slug: "womens-bags" becomes "Women's Bags". */
export const categoryLabel = (slug: string) =>
  slug
    .replace(/^(wo)?mens-/, (prefix) => prefix.replace('mens-', "men's-"))
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

export const categoryPath = (slug: string) => `/?category=${encodeURIComponent(slug)}`

/** Shown first on the home page, when the catalogue has them. */
const FEATURED = [
  'smartphones',
  'womens-dresses',
  'fragrances',
  'furniture',
  'laptops',
  'mens-shoes',
  'womens-bags',
  'sunglasses',
]

export function featuredFirst<T extends { category: string }>(products: T[]): T[] {
  const rank = ({ category }: T) => {
    const index = FEATURED.indexOf(category)
    return index === -1 ? FEATURED.length : index
  }
  return products.toSorted((a, b) => rank(a) - rank(b))
}
