import { sectionName, sectionsOf } from '@/features/home/model'
import { DEFAULT_SITE, lookOf, type Site } from '@/features/site/model'
import type { HomeContent, StoreData } from './model'

export interface Activity {
  /** Given when saved. */
  id?: string
  at: string
  by: string
  text: string
}

export const ACTIVITY_LIMIT = 500

/** Drops empty values, so filling in a field with nothing does not count as a change. */
function prune(value: unknown): unknown {
  if (Array.isArray(value)) return value.length > 0 ? value.map(prune) : undefined
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value)
      .map(([key, item]) => [key, prune(item)] as const)
      .filter(([, item]) => item !== undefined)
      .toSorted(([a], [b]) => (a < b ? -1 : 1))
    return entries.length > 0 ? Object.fromEntries(entries) : undefined
  }
  return value === '' ? undefined : value
}

const same = (a: unknown, b: unknown) =>
  a === b || JSON.stringify(prune(a)) === JSON.stringify(prune(b))

interface ListOptions<T> {
  /** Singular and plural. */
  nouns: [string, string]
  key: (item: T) => string | number
  name: (item: T) => string
  /** Says what changed about one item. */
  detail?: (before: T, after: T) => string
}

function compareLists<T>(
  before: T[],
  after: T[],
  { nouns: [noun, plural], key, name, detail }: ListOptions<T>,
): string[] {
  if (before === after) return []
  const old = new Map(before.map((item) => [key(item), item]))
  const current = new Set(after.map(key))
  const added = after.filter((item) => !old.has(key(item)))
  const removed = before.filter((item) => !current.has(key(item)))
  const changed = after.filter((item) => old.has(key(item)) && !same(old.get(key(item)), item))

  const describe = (verb: string, items: T[]) => {
    if (items.length === 0) return []
    if (items.length > 1) return [`${verb} ${items.length} ${plural}`]
    const item = items[0]!
    const more = verb === 'Changed' ? detail?.(old.get(key(item))!, item) : ''
    return [`${verb} ${noun} ${name(item)}${more ? `: ${more}` : ''}`]
  }
  const lines = [
    ...describe('Added', added),
    ...describe('Deleted', removed),
    ...describe('Changed', changed),
  ]
  const moved = before.length === after.length && before.some((it, at) => key(it) !== key(after[at]!))
  return lines.length === 0 && moved ? [`Reordered ${plural}`] : lines
}

const FIELD_NAMES: Record<string, string> = {
  title: 'name',
  discountPercentage: 'discount',
  images: 'images',
  thumbnail: 'images',
  sku: 'SKU',
  prices: 'country prices',
  unavailableIn: 'countries',
  shippingInformation: 'delivery',
  warrantyInformation: 'warranty',
  returnPolicy: 'returns',
  minimumOrderQuantity: 'minimum order',
  body: 'text',
  showName: 'name beside the logo',
  darkColour: 'dark colour',
  taglineTranslations: 'tagline translations',
  darkLogo: 'logo for dark backgrounds',
  shape: 'corners',
  loginImage: 'login picture',
  shareTitle: 'link preview',
  shareText: 'link preview',
  shareImage: 'link preview',
  titleTranslations: 'heading translations',
  startsOn: 'first day',
  endsOn: 'last day',
  items: 'content',
  source: 'products shown',
  maxPrice: 'highest price',
  productIds: 'products',
}

/** The names of the fields that differ. */
function changedFields<T extends object>(before: T, after: T) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof T & string>
  // Follows from the stock.
  keys.delete('availabilityStatus' as keyof T & string)
  const names = [...keys]
    .filter((key) => !same(before[key], after[key]))
    .map((key) => FIELD_NAMES[key] ?? key)
  return [...new Set(names)].join(', ')
}

/** Says in words what differs between two states of the store. */
export function describeChange(before: StoreData, after: StoreData): string {
  const lines = [
    ...compareLists(before.products, after.products, {
      nouns: ['product', 'products'],
      key: ({ id }) => id,
      name: ({ title }) => `“${title}”`,
      detail: (a, b) => {
        const fields = changedFields(a, b)
        return fields === 'stock' ? `stock ${a.stock} to ${b.stock}` : fields
      },
    }),
    ...compareLists(before.categories, after.categories, {
      nouns: ['category', 'categories'],
      key: ({ slug }) => slug,
      name: ({ name }) => `“${name}”`,
      detail: changedFields,
    }),
    ...compareLists(before.orders, after.orders, {
      nouns: ['order', 'orders'],
      key: ({ number }) => number,
      name: ({ number }) => String(number),
      detail: (a, b) =>
        a.status !== b.status
          ? b.status
          : b.return && a.return?.status !== b.return.status
            ? `return ${b.return.status}`
            : changedFields(a, b),
    }),
    ...compareLists(before.coupons, after.coupons, {
      nouns: ['coupon', 'coupons'],
      key: ({ code }) => code,
      name: ({ code }) => code,
      detail: (a, b) => changedFields({ ...a, used: 0 }, { ...b, used: 0 }),
    }),
    ...compareLists(before.regions.countries, after.regions.countries, {
      nouns: ['country', 'countries'],
      key: ({ code }) => code,
      name: ({ code }) => code,
      detail: changedFields,
    }),
    // By account, because the log outlives a customer's erased name.
    ...compareLists(Object.entries(before.customers), Object.entries(after.customers), {
      nouns: ['customer', 'customers'],
      key: ([id]) => id,
      name: ([id]) => `no. ${id}`,
      detail: ([, a], [, b]) =>
        a.blocked !== b.blocked ? (b.blocked ? 'blocked' : 'unblocked') : 'note',
    }),
  ]
  const [site, nextSite] = [before.site ?? DEFAULT_SITE, after.site ?? DEFAULT_SITE]
  lines.push(
    ...compareLists(site.pages, nextSite.pages, {
      nouns: ['page', 'pages'],
      key: ({ slug }) => slug,
      name: ({ title }) => `“${title}”`,
      detail: changedFields,
    }),
  )
  const branded = (it: Site) => ({ ...it, pages: [], look: undefined, ...lookOf(it) })
  const branding = changedFields(branded(site), branded(nextSite))
  if (branding) lines.push(`Changed the branding: ${branding}`)
  const { rates, defaultCountry, languages } = before.regions
  if (!same(rates, after.regions.rates)) lines.push('Changed exchange rates')
  if (defaultCountry !== after.regions.defaultCountry) {
    lines.push(`Made ${after.regions.defaultCountry} the default country`)
  }
  if (!same(languages, after.regions.languages)) lines.push('Changed the languages offered')
  const withoutSections = (home: HomeContent) => ({ ...home, sections: undefined })
  const sections = compareLists(sectionsOf(before.home), sectionsOf(after.home), {
    nouns: ['home page section', 'home page sections'],
    key: ({ id }) => id,
    name: sectionName,
    detail: changedFields,
  })
  lines.push(...sections)
  if (sections.length === 0 && !same(withoutSections(before.home), withoutSections(after.home))) {
    lines.push('Changed the home page')
  }
  if (!same(before.homeTranslations, after.homeTranslations)) {
    lines.push('Changed home page translations')
  }
  return lines.join('. ')
}

/** Adds what `after` changed to its log. */
export function withActivity(before: StoreData, after: StoreData, by: string): StoreData {
  const text = before === after ? '' : describeChange(before, after)
  if (!text) return after
  const entry = { at: new Date().toISOString(), by, text }
  return { ...after, activity: [entry, ...after.activity].slice(0, ACTIVITY_LIMIT) }
}
