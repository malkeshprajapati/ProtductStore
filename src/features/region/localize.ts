import { categoryLabel } from '@/features/products/categories'
import { localizeSection } from '@/features/home/model'
import { DEFAULT_HOME, type HomeContent, type HomeText } from '@/features/store/model'
import { CATEGORY_NAMES, translate, type MessageKey } from './messages'
import type { Language } from './model'

type Translations<T> = Partial<Record<Language, T>>

interface Translatable {
  title: string
  description: string
  translations?: Translations<{ title?: string; description?: string }>
}

export function localizeProduct<T extends Translatable>(product: T, language: Language): T {
  const text = product.translations?.[language]
  if (!text) return product
  return {
    ...product,
    title: text.title || product.title,
    description: text.description || product.description,
  }
}

/** The built-in translation of a category, unless the owner has renamed it. */
export const builtInName = (slug: string, name: string, language: Language) =>
  name === categoryLabel(slug) ? CATEGORY_NAMES[language]?.[slug] : undefined

export const localizeCategory = <
  T extends { slug: string; name: string; translations?: Translations<string> },
>(
  category: T,
  language: Language,
) => {
  const { slug, name, translations } = category
  return { slug, name: translations?.[language] || builtInName(slug, name, language) || name }
}

const BUILT_IN: Partial<Record<keyof HomeText, MessageKey>> = {
  heroTitle: 'tagline',
  heroText: 'heroText',
  tilesTitle: 'shopByCategory',
  dealsTitle: 'topDeals',
}

export const homeText = (home: HomeContent): HomeText => ({
  announcement: home.announcement.text,
  heroTitle: home.hero.title,
  heroText: home.hero.text,
  tilesTitle: home.categories.title,
  dealsTitle: home.deals.title,
})

/** The built-in translation of a home page text, unless the owner has changed the text. */
export function builtInText(home: HomeContent, field: keyof HomeText, language: Language) {
  const message = BUILT_IN[field]
  const unchanged = homeText(home)[field] === homeText(DEFAULT_HOME)[field]
  return message && unchanged ? translate(language, language, message) : undefined
}

export function localizeHome(
  home: HomeContent,
  translations: Translations<Partial<HomeText>>,
  language: Language,
): HomeContent {
  if (language === 'en') return home
  const { sections } = home
  const text = (field: keyof HomeText) =>
    translations[language]?.[field] || builtInText(home, field, language) || homeText(home)[field]
  return {
    announcement: { ...home.announcement, text: text('announcement') },
    hero: { ...home.hero, title: text('heroTitle'), text: text('heroText') },
    categories: { ...home.categories, title: text('tilesTitle') },
    deals: { ...home.deals, title: text('dealsTitle') },
    ...(sections && { sections: sections.map((it) => localizeSection(it, language)) }),
  }
}
