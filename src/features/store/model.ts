import { categoryLabel } from '@/features/products/categories'
import {
  COUPON_KINDS,
  ORDER_STATUSES,
  PAYMENTS,
  RETURN_STATUSES,
  type Coupon,
  type Order,
} from '@/features/orders/model'
import type { CustomerRecord } from '@/features/orders/customers'
import type { Category, Product, Review } from '@/features/products/api'
import { REVIEW_STATUSES } from '@/features/products/reviews'
import { areSections, type HomeSection } from '@/features/home/model'
import { DEFAULT_REGIONS, isLanguage, type Language, type Regions } from '@/features/region/model'
import { isSite, type Site } from '@/features/site/model'
import type { Activity } from './activity'

export type ProductStatus = 'active' | 'draft'

export interface StoreProduct extends Product {
  status: ProductStatus
  /** Codes of the countries that do not sell it. */
  unavailableIn?: string[]
  translations?: Partial<Record<Language, { title?: string; description?: string }>>
}

export interface StoreCategory extends Category {
  /** A hidden category takes its products out of the store with it. */
  visible: boolean
  translations?: Partial<Record<Language, string>>
}

export interface HomeContent {
  announcement: { enabled: boolean; text: string }
  hero: {
    title: string
    text: string
    /** Adds "with savings of up to N%" after the text. */
    showSavings: boolean
    /** Empty means the best-rated product of each leading category. */
    productIds: number[]
  }
  /** Empty means the default order. */
  categories: { enabled: boolean; title: string; slugs: string[] }
  /** Empty means the biggest discounts. */
  deals: { enabled: boolean; title: string; productIds: number[] }
  /** Everything on the page, in order. Read it with `sectionsOf`; missing until it is changed. */
  sections?: HomeSection[]
}

/** The home page's texts, which are what a translation replaces. */
export interface HomeText {
  announcement: string
  heroTitle: string
  heroText: string
  tilesTitle: string
  dealsTitle: string
}

/** Everything the admin panel controls. documents.ts says how it is saved. */
export interface StoreData {
  version: 5
  products: StoreProduct[]
  categories: StoreCategory[]
  home: HomeContent
  homeTranslations: Partial<Record<Language, Partial<HomeText>>>
  /** Missing until the owner first changes it. */
  site?: Site
  regions: Regions
  /** Newest first. */
  orders: Order[]
  coupons: Coupon[]
  /** The highest order number given out. Shoppers cannot see others' orders to work it out. */
  lastOrder?: number
  /** What the store knows about shoppers beyond their orders, by user id. */
  customers: Record<string, CustomerRecord>
  /** Newest first. */
  activity: Activity[]
}

/** Version 1 came before countries and languages. */
type StoreDataV1 = Pick<StoreDataV3, 'products' | 'categories' | 'home'> & { version: 1 }
/** Version 2 came before orders and coupons. */
type StoreDataV2 = Omit<StoreDataV3, 'version' | 'orders' | 'coupons'> & { version: 2 }
/** In version 4 accounts had numbers, and the staff list was kept here. */
type OrderV4 = Omit<Order, 'userId'> & { userId: number }
type StoreDataV4 = Omit<StoreData, 'version' | 'orders' | 'products'> & {
  version: 4
  orders: OrderV4[]
  products: (Omit<StoreProduct, 'reviews'> & {
    reviews: (Omit<Review, 'userId'> & { userId?: number })[]
  })[]
  staff?: unknown
}
/** Version 3 came before customers, staff, the log and exchange rates on orders. */
type StoreDataV3 = Omit<StoreDataV4, 'version' | 'orders' | 'customers' | 'staff' | 'activity'> & {
  version: 3
  orders: Omit<OrderV4, 'rate'>[]
}
export type SavedStore = StoreData | StoreDataV4 | StoreDataV3 | StoreDataV2 | StoreDataV1

/** Sample customers had negative numbers. */
const accountId = (id: number) => (id < 0 ? `sample-${-id}` : String(id))

export function upgrade(saved: SavedStore): StoreData {
  if (saved.version === 5) return saved
  if (saved.version === 4) {
    return {
      version: 5,
      categories: saved.categories,
      home: saved.home,
      homeTranslations: saved.homeTranslations,
      regions: saved.regions,
      coupons: saved.coupons,
      activity: saved.activity,
      orders: saved.orders.map((order) => ({ ...order, userId: accountId(order.userId) })),
      products: saved.products.map((product) => ({
        ...product,
        reviews: product.reviews.map(({ userId, ...review }) =>
          userId === undefined ? review : { ...review, userId: accountId(userId) },
        ),
      })),
      customers: Object.fromEntries(
        Object.entries(saved.customers).map(([id, record]) => [accountId(Number(id)), record]),
      ),
    }
  }
  if (saved.version === 3) {
    const { rates } = saved.regions
    return upgrade({
      ...saved,
      version: 4,
      orders: saved.orders.map((order) => ({ ...order, rate: rates[order.currency] ?? 1 })),
      customers: {},
      activity: [],
    })
  }
  if (saved.version === 2) return upgrade({ ...saved, version: 3, orders: [], coupons: [] })
  return upgrade({ ...saved, version: 2, homeTranslations: {}, regions: DEFAULT_REGIONS })
}

export const HERO_LIMIT = 4
export const TILE_LIMIT = 8
export const DEALS_LIMIT = 5
export const LOW_STOCK = 10

export const DEFAULT_HOME: HomeContent = {
  announcement: { enabled: false, text: '' },
  hero: {
    title: 'Everything you love, in one store.',
    text: 'Fashion, beauty, tech and home',
    showSavings: true,
    productIds: [],
  },
  categories: { enabled: true, title: 'Shop by category', slugs: [] },
  deals: { enabled: true, title: 'Top deals', productIds: [] },
}

export const availability = (stock: number) =>
  stock <= 0 ? 'Out of Stock' : stock <= LOW_STOCK ? 'Low Stock' : 'In Stock'

/** Names each review that came with the catalogue, so that it can be found again. */
const withReviewIds = (product: StoreProduct): StoreProduct => ({
  ...product,
  reviews: product.reviews.map((review, index) => ({
    ...review,
    id: review.id ?? `${product.id}-${index}`,
  })),
})

/** The starting point for the admin panel: the API's catalogue, all of it live. */
export function createStore(products: Product[], slugs: string[]): StoreData {
  const all = new Set([...slugs, ...products.map(({ category }) => category)])
  return {
    version: 5,
    products: products.map((product) => withReviewIds({ ...product, status: 'active' })),
    categories: [...all].map((slug) => ({ slug, name: categoryLabel(slug), visible: true })),
    home: DEFAULT_HOME,
    homeTranslations: {},
    regions: DEFAULT_REGIONS,
    orders: [],
    coupons: [],
    customers: {},
    activity: [],
  }
}

export const slugify = (name: string) =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')

export const nextProductId = (products: { id: number }[]) =>
  products.reduce((highest, { id }) => Math.max(highest, id), 0) + 1

type Shape = 'string' | 'number' | 'boolean' | 'string[]' | 'number[]' | { [key: string]: Shape }

function matches(value: unknown, shape: Shape): boolean {
  if (typeof shape === 'object') {
    return (
      typeof value === 'object' &&
      value !== null &&
      Object.entries(shape).every(([key, inner]) =>
        matches((value as Record<string, unknown>)[key], inner),
      )
    )
  }
  if (shape.endsWith('[]')) {
    return Array.isArray(value) && value.every((item) => typeof item === shape.slice(0, -2))
  }
  return typeof value === shape && (shape !== 'number' || Number.isFinite(value))
}

const PRODUCT: Shape = {
  id: 'number',
  title: 'string',
  category: 'string',
  price: 'number',
  discountPercentage: 'number',
  rating: 'number',
  thumbnail: 'string',
  description: 'string',
  stock: 'number',
  sku: 'string',
  weight: 'number',
  dimensions: { width: 'number', height: 'number', depth: 'number' },
  warrantyInformation: 'string',
  shippingInformation: 'string',
  returnPolicy: 'string',
  minimumOrderQuantity: 'number',
  images: 'string[]',
  meta: { qrCode: 'string' },
}
const REVIEW: Shape = { rating: 'number', comment: 'string', date: 'string', reviewerName: 'string' }
const CATEGORY: Shape = { slug: 'string', name: 'string', visible: 'boolean' }
const HOME: Shape = {
  announcement: { enabled: 'boolean', text: 'string' },
  hero: { title: 'string', text: 'string', showSavings: 'boolean', productIds: 'number[]' },
  categories: { enabled: 'boolean', title: 'string', slugs: 'string[]' },
  deals: { enabled: 'boolean', title: 'string', productIds: 'number[]' },
}

const COUNTRY: Shape = {
  code: 'string',
  currency: 'string',
  enabled: 'boolean',
  tax: { name: 'string', rate: 'number', included: 'boolean' },
  wholePrices: 'boolean',
  shipping: { fee: 'number', minDays: 'number', maxDays: 'number' },
}

/** Whether `value` is missing, or a plain object whose values all pass. */
const isMap = (value: unknown, test: (item: unknown, key: string) => boolean) =>
  value === undefined ||
  (typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(([key, item]) => test(item, key)))

const isText = (value: unknown) => value === undefined || typeof value === 'string'
const isPositive = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

function isRegions(value: unknown): value is Regions {
  if (!matches(value, { defaultCountry: 'string', languages: 'string[]', rates: {} })) return false
  const { countries, defaultCountry, languages, rates } = value as Regions
  return (
    Array.isArray(countries) &&
    new Set(countries.map((it) => it?.code)).size === countries.length &&
    countries.every(
      (it) =>
        matches(it, COUNTRY) &&
        /^[A-Z]{2}$/.test(it.code) &&
        /^[A-Z]{3}$/.test(it.currency) &&
        isLanguage(it.language) &&
        (it.shipping.freeOver === null || matches(it.shipping.freeOver, 'number')) &&
        isPositive(rates[it.currency]),
    ) &&
    countries.some(({ code, enabled }) => enabled && code === defaultCountry) &&
    languages.every(isLanguage) &&
    languages.includes('en')
  )
}

const ORDER: Shape = {
  number: 'number',
  placedAt: 'string',
  country: 'string',
  currency: 'string',
  wholePrices: 'boolean',
  taxName: 'string',
  taxRate: 'number',
  taxIncluded: 'boolean',
  customer: { name: 'string', email: 'string', phone: 'string' },
  address: { line1: 'string', line2: 'string', city: 'string', region: 'string', postcode: 'string' },
  coupon: 'string',
  tracking: 'string',
  subtotal: 'number',
  discount: 'number',
  shipping: 'number',
  tax: 'number',
  total: 'number',
}
const LINE: Shape = {
  productId: 'number',
  title: 'string',
  sku: 'string',
  quantity: 'number',
  price: 'number',
}
const COUPON: Shape = {
  code: 'string',
  value: 'number',
  minSpend: 'number',
  countries: 'string[]',
  startsOn: 'string',
  endsOn: 'string',
  enabled: 'boolean',
}

const isDate = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value))
const isListOf = (value: unknown, shape: Shape) =>
  Array.isArray(value) && value.every((item) => matches(item, shape))
const unique = <T>(items: T[], key: (item: T) => unknown) =>
  new Set(items.map(key)).size === items.length

const isOrder = (order: Order) =>
  matches(order, ORDER) &&
  isDate(order.placedAt) &&
  /^[A-Z]{2}$/.test(order.country) &&
  /^[A-Z]{3}$/.test(order.currency) &&
  isLanguage(order.language) &&
  ORDER_STATUSES.includes(order.status) &&
  PAYMENTS.includes(order.payment) &&
  isListOf(order.lines, LINE) &&
  isListOf(order.history, { status: 'string', at: 'string' }) &&
  order.history.every(({ status, at }) => ORDER_STATUSES.includes(status) && isDate(at)) &&
  (order.rate === undefined || isPositive(order.rate)) &&
  (order.return === null ||
    (matches(order.return, { reason: 'string', refund: 'number' }) &&
      isDate(order.return.requestedAt) &&
      RETURN_STATUSES.includes(order.return.status) &&
      isListOf(order.return.lines, { productId: 'number', quantity: 'number' })))

const isCoupon = (coupon: Coupon) =>
  matches(coupon, COUPON) &&
  COUPON_KINDS.includes(coupon.kind) &&
  (coupon.limit === null || matches(coupon.limit, 'number'))

/** Reads an exported file. Throws an error fit to show when it is not usable. */
export function parseStore(text: string): StoreData {
  let data: (Omit<Partial<StoreData>, 'version'> & { version?: number }) | null
  try {
    data = JSON.parse(text) as typeof data
  } catch {
    throw new Error('This is not a JSON file.')
  }
  if (
    ![1, 2, 3, 4, 5].includes(data?.version ?? 0) ||
    !data ||
    !Array.isArray(data.products) ||
    !Array.isArray(data.categories)
  ) {
    throw new Error('This file was not exported from this admin panel.')
  }
  if (
    !data.categories.every(
      (category) => matches(category, CATEGORY) && isMap(category.translations, isText),
    )
  ) {
    throw new Error('A category in this file is incomplete.')
  }
  if (data.site !== undefined && !isSite(data.site)) {
    throw new Error('The branding or pages in this file are incomplete.')
  }
  if (
    !matches(data.home, HOME) ||
    (data.home!.sections !== undefined && !areSections(data.home!.sections))
  ) {
    throw new Error('The home page content in this file is incomplete.')
  }

  if (data.version! >= 4) {
    const { customers, activity } = data
    if (
      !customers ||
      !isMap(customers, (it) => matches(it, { note: 'string', blocked: 'boolean' })) ||
      !data.orders?.every(({ rate }) => isPositive(rate))
    ) {
      throw new Error('The customers in this file are incomplete.')
    }
    if (
      !isListOf(activity, { at: 'string', by: 'string', text: 'string' }) ||
      !activity!.every(({ at }) => isDate(at))
    ) {
      throw new Error('The activity in this file is incomplete.')
    }
  }
  const idType = data.version === 5 ? 'string' : 'number'
  if (data.version! >= 3) {
    const { orders, coupons } = data
    if (!Array.isArray(orders) || !orders.every((order) => isOrder(order) && typeof order.userId === idType) || !unique(orders, (it) => it.number)) {
      throw new Error('An order in this file is incomplete or repeated.')
    }
    if (!Array.isArray(coupons) || !coupons.every(isCoupon) || !unique(coupons, (it) => it.code)) {
      throw new Error('A coupon in this file is incomplete or repeated.')
    }
  }
  if (data.version !== 1) {
    if (!isRegions(data.regions)) throw new Error('The countries in this file are incomplete.')
    if (
      !data.homeTranslations ||
      !isMap(data.homeTranslations, (text) => text !== undefined && isMap(text, isText))
    ) {
      throw new Error('The translations in this file are incomplete.')
    }
  }

  const slugs = new Set(data.categories.map(({ slug }) => slug))
  const ids = new Set<number>()
  data.products.forEach((product, index) => {
    const valid =
      matches(product, PRODUCT) &&
      (product.brand === undefined || typeof product.brand === 'string') &&
      isMap(product.prices, isPositive) &&
      (product.unavailableIn === undefined || matches(product.unavailableIn, 'string[]')) &&
      isMap(product.translations, (text) => isMap(text, isText)) &&
      (product.status === 'active' || product.status === 'draft') &&
      Array.isArray(product.reviews) &&
      product.reviews.every(
        (review) =>
          matches(review, REVIEW) &&
          isDate(review.date) &&
          (review.userId === undefined || typeof review.userId === idType) &&
          (review.status === undefined || REVIEW_STATUSES.includes(review.status)),
      ) &&
      slugs.has(product.category) &&
      !ids.has(product.id)
    if (!valid) throw new Error(`Product ${index + 1} in this file is incomplete or repeated.`)
    ids.add(product.id)
  })
  if (slugs.size !== data.categories.length) throw new Error('A category in this file is repeated.')
  const store = upgrade(data as SavedStore)
  return { ...store, products: store.products.map(withReviewIds) }
}

/** The parts of the store that an import or a reset replaces. The rest is about real people. */
export const catalogueOf = ({
  products,
  categories,
  home,
  homeTranslations,
  site,
  regions,
  coupons,
}: StoreData) => ({
  products,
  categories,
  home,
  homeTranslations,
  regions,
  coupons,
  // The original catalogue has none, so a reset keeps the owner's.
  ...(site && { site }),
})
