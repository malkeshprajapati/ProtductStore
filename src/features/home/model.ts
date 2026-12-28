import { isLanguage, type Language } from '@/features/region/model'
import { isPicture, isSafeLink } from '@/features/site/model'
import type { HomeContent } from '@/features/store/model'

/** These have their settings beside the sections, in HomeContent. They can be hidden, not deleted. */
export const BUILT_IN_SECTIONS = ['hero', 'categories', 'deals'] as const
/** These are made of items, each with its own text. */
const ITEM_SECTIONS = ['slides', 'promos', 'perks'] as const
export const ADDED_SECTIONS = ['slides', 'products', 'promos', 'perks'] as const
const SECTION_TYPES = [...BUILT_IN_SECTIONS, ...ADDED_SECTIONS]

export type BuiltInSection = (typeof BUILT_IN_SECTIONS)[number]
export type ItemSection = (typeof ITEM_SECTIONS)[number]
export type AddedSection = (typeof ADDED_SECTIONS)[number]
export type SectionType = BuiltInSection | AddedSection

/** Which products a row shows. All but the first keep themselves up to date. */
export const SOURCES = ['chosen', 'newest', 'rating', 'discount', 'price'] as const
export type Source = (typeof SOURCES)[number]

export const PERK_ICONS = ['delivery', 'returns', 'secure', 'support', 'quality', 'gift', 'price', 'store'] as const
export type PerkIcon = (typeof PERK_ICONS)[number]

/** One slide, tile or reason. Each kind uses only some of the fields. */
export interface HomeItem {
  id: string
  title: string
  text: string
  /** The words on the button. */
  button: string
  link: string
  /** A picture's address or data. */
  image: string
  icon: PerkIcon
  translations: Partial<Record<Language, { title?: string; text?: string; button?: string }>>
}

export interface HomeSection {
  id: string
  type: SectionType
  visible: boolean
  /** The first and last day it is shown, or empty. */
  startsOn: string
  endsOn: string
  title: string
  titleTranslations: Partial<Record<Language, string>>
  items: HomeItem[]
  // What a row of products shows.
  source: Source
  /** Empty means any. */
  category: string
  /** In US dollars, before tax. */
  maxPrice: number | null
  productIds: number[]
}

export const SECTIONS_LIMIT = 15
export const ITEM_LIMITS: Record<ItemSection, number> = { slides: 5, promos: 3, perks: 4 }
export const ROW_LIMIT = 5
/** All pictures together, in characters. Every shopper downloads them with the home page. */
export const PICTURES_LIMIT = 700_000

export const hasItems = (type: SectionType): type is ItemSection =>
  (ITEM_SECTIONS as readonly string[]).includes(type)
export const isBuiltIn = (type: SectionType): type is BuiltInSection =>
  (BUILT_IN_SECTIONS as readonly string[]).includes(type)

const newId = () => Math.random().toString(36).slice(2, 10)

export const newItem = (item: Partial<HomeItem> = {}): HomeItem => ({
  id: newId(),
  title: '',
  text: '',
  button: '',
  link: '',
  image: '',
  icon: 'delivery',
  translations: {},
  ...item,
})

/** The usual reasons, to be made to fit the store. */
const startingPerks = () => [
  newItem({
    icon: 'delivery',
    title: 'Fast delivery',
    text: 'To your door in a few days',
    translations: {
      ar: { title: 'توصيل سريع', text: 'إلى باب منزلك خلال أيام' },
      hi: { title: 'तेज़ डिलीवरी', text: 'कुछ ही दिनों में आपके घर' },
    },
  }),
  newItem({
    icon: 'returns',
    title: 'Easy returns',
    text: 'Ask for one from your orders',
    translations: {
      ar: { title: 'إرجاع سهل', text: 'اطلبه من صفحة طلباتك' },
      hi: { title: 'आसान वापसी', text: 'अपने ऑर्डर से अनुरोध करें' },
    },
  }),
  newItem({
    icon: 'support',
    title: 'Here to help',
    text: 'Contact us with any question',
    translations: {
      ar: { title: 'نحن هنا للمساعدة', text: 'تواصل معنا لأي سؤال' },
      hi: { title: 'मदद के लिए तैयार', text: 'किसी भी सवाल के लिए संपर्क करें' },
    },
  }),
]

const blank = (type: SectionType, id: string): HomeSection => ({
  id,
  type,
  visible: true,
  startsOn: '',
  endsOn: '',
  title: '',
  titleTranslations: {},
  items: [],
  source: 'newest',
  category: '',
  maxPrice: null,
  productIds: [],
})

export function newSection(type: AddedSection): HomeSection {
  const section = blank(type, newId())
  if (type === 'perks') return { ...section, items: startingPerks() }
  return hasItems(type) ? { ...section, items: [newItem()] } : section
}

/** The sections in order. A store from before they could be arranged has the built-in ones. */
export function sectionsOf(home: HomeContent): HomeSection[] {
  const saved = home.sections ?? []
  const missing = BUILT_IN_SECTIONS.filter((type) => !saved.some((it) => it.type === type))
  return [...saved, ...missing.map((type) => blank(type, type))].map((section) =>
    // These two could be turned off before there were sections, so that is where it is kept.
    section.type === 'categories' || section.type === 'deals'
      ? { ...section, visible: home[section.type].enabled }
      : section,
  )
}

export function withSections(
  home: HomeContent,
  change: (sections: HomeSection[]) => HomeSection[],
): HomeContent {
  const sections = change(sectionsOf(home))
  const shows = (type: SectionType) => sections.some((it) => it.type === type && it.visible)
  return {
    ...home,
    sections,
    categories: { ...home.categories, enabled: shows('categories') },
    deals: { ...home.deals, enabled: shows('deals') },
  }
}

export const SECTION_NAMES: Record<SectionType, string> = {
  hero: 'Main banner',
  categories: 'Category tiles',
  deals: 'Deals',
  slides: 'Sliding banners',
  products: 'Product row',
  promos: 'Promo tiles',
  perks: 'Why shop with us',
}
/** Tells apart two of the same kind by what they say. */
export const sectionName = ({ type, title, items }: HomeSection) => {
  const detail = title || (type === 'perks' ? '' : items[0]?.title)
  return SECTION_NAMES[type] + (detail ? ` “${detail}”` : '')
}

export type SectionState = 'Visible' | 'Hidden' | 'Scheduled' | 'Ended'

/** Days begin and end at midnight where the reader is. */
export function sectionState(
  { visible, startsOn, endsOn }: Pick<HomeSection, 'visible' | 'startsOn' | 'endsOn'>,
  now = new Date(),
): SectionState {
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
  if (!visible) return 'Hidden'
  if (endsOn && today > endsOn) return 'Ended'
  return startsOn && today < startsOn ? 'Scheduled' : 'Visible'
}

interface RowProduct {
  id: number
  category: string
  price: number
  discountPercentage: number
  rating: number
}
const salePrice = ({ price, discountPercentage }: RowProduct) =>
  price * (1 - discountPercentage / 100)

const ORDERS: Record<Exclude<Source, 'chosen'>, (a: RowProduct, b: RowProduct) => number> = {
  newest: (a, b) => b.id - a.id,
  rating: (a, b) => b.rating - a.rating,
  discount: (a, b) => b.discountPercentage - a.discountPercentage,
  price: (a, b) => salePrice(a) - salePrice(b),
}

/** The products of a row, out of all that the shopper may see. */
export function rowProducts<T extends RowProduct>(
  { source, category, maxPrice, productIds }: HomeSection,
  products: T[],
): T[] {
  if (source === 'chosen') {
    return productIds.flatMap((id) => products.find((it) => it.id === id) ?? []).slice(0, ROW_LIMIT)
  }
  return products
    .filter(
      (it) =>
        (!category || it.category === category) &&
        (maxPrice === null || salePrice(it) <= maxPrice) &&
        (source !== 'discount' || Math.round(it.discountPercentage) > 0),
    )
    .toSorted(ORDERS[source])
    .slice(0, ROW_LIMIT)
}

export const localizeSection = (section: HomeSection, language: Language): HomeSection => ({
  ...section,
  title: section.titleTranslations[language] || section.title,
  items: section.items.map((item) => {
    const text = item.translations[language]
    return {
      ...item,
      title: text?.title || item.title,
      text: text?.text || item.text,
      button: text?.button || item.button,
    }
  }),
})

const isText = (value: unknown) => typeof value === 'string'
const isMap = (value: unknown, test: (item: unknown) => boolean) =>
  typeof value === 'object' &&
  value !== null &&
  Object.entries(value).every(([language, item]) => isLanguage(language) && test(item))
const isDay = (value: unknown) => isText(value) && /^(\d{4}-\d\d-\d\d)?$/.test(value as string)
const oneOf = (list: readonly string[], value: unknown) => list.includes(value as string)

const isItem = (item: HomeItem | null) =>
  !!item &&
  [item.id, item.title, item.text, item.button, item.link, item.image].every(isText) &&
  (item.link === '' || isSafeLink(item.link)) &&
  isPicture(item.image) &&
  oneOf(PERK_ICONS, item.icon) &&
  isMap(item.translations, (it) => typeof it === 'object' && !!it && Object.values(it).every(isText))

/** Checks what an imported file says. */
export function areSections(value: unknown): value is HomeSection[] {
  const isUnique = (list: { id: string }[]) => new Set(list.map(({ id }) => id)).size === list.length
  return (
    Array.isArray(value) &&
    (value as (HomeSection | null)[]).every(
      (it) =>
        !!it &&
        isText(it.id) &&
        oneOf(SECTION_TYPES, it.type) &&
        // The built-in ones are found by their type, so there is one of each.
        (!isBuiltIn(it.type) || it.id === it.type) &&
        typeof it.visible === 'boolean' &&
        isDay(it.startsOn) &&
        isDay(it.endsOn) &&
        isText(it.title) &&
        isMap(it.titleTranslations, isText) &&
        Array.isArray(it.items) &&
        it.items.every(isItem) &&
        isUnique(it.items) &&
        oneOf(SOURCES, it.source) &&
        isText(it.category) &&
        (it.maxPrice === null || (typeof it.maxPrice === 'number' && it.maxPrice > 0)) &&
        Array.isArray(it.productIds) &&
        it.productIds.every((id) => typeof id === 'number'),
    ) &&
    isUnique(value as HomeSection[])
  )
}
