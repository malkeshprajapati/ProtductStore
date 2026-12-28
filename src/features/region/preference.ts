import { createPersisted } from '@/lib/persisted'
import { isLanguage, type Language } from './model'

/** What the shopper chose. Anything missing follows from their browser and the store's settings. */
export interface Preference {
  country?: string
  language?: Language
}

export const parsePreference = (value: unknown): Preference => {
  const saved = value as Preference | null
  return {
    country: typeof saved?.country === 'string' ? saved.country : undefined,
    language: isLanguage(saved?.language) ? saved.language : undefined,
  }
}

export const preference = createPersisted<Preference>('store.region', parsePreference)

export const usePreference = preference.use
export const setPreference = (change: Preference) =>
  preference.set({ ...preference.get(), ...change })

/** The countries in the browser's language settings: "en-IN" suggests India. */
export const browserCountries = () =>
  navigator.languages.flatMap((tag) => {
    try {
      return new Intl.Locale(tag).region ?? []
    } catch {
      return []
    }
  })
