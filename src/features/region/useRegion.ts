import { queryOptions, useQuery } from '@tanstack/react-query'
import { useLayoutEffect, useMemo } from 'react'
import { readCatalogue } from '@/features/store/db'
import { translate, type MessageKey } from './messages'
import {
  countryName,
  DEFAULT_REGIONS,
  direction,
  findCountry,
  formatMoney,
  quote,
  type RegionKey,
} from './model'
import { browserCountries, usePreference } from './preference'

export const regionsQuery = queryOptions({
  queryKey: ['products', 'regions'],
  queryFn: async () => (await readCatalogue())?.regions ?? DEFAULT_REGIONS,
  staleTime: Infinity,
})

/** The shopper's country and language, with everything needed to write text and prices for them. */
export function useRegion() {
  const { data: regions = DEFAULT_REGIONS } = useQuery(regionsQuery)
  const preference = usePreference()

  return useMemo(() => {
    const sold = (code?: string) => regions.countries.some((it) => it.enabled && it.code === code)
    const code = sold(preference.country) ? preference.country : browserCountries().find(sold)
    const country = findCountry(regions, code)
    const language =
      [preference.language, country.language].find((it) => it && regions.languages.includes(it)) ??
      'en'
    const locale = `${language}-${country.code}`
    const key: RegionKey = { country: country.code, language }

    return {
      regions,
      country,
      language,
      /** Identifies the region in queries. */
      key,
      name: countryName(country.code, language),
      t: (message: MessageKey, params?: Record<string, string | number>) =>
        translate(language, locale, message, params),
      money: (amount: number) => formatMoney(amount, country, language),
      quote: (product: Parameters<typeof quote>[0]) => quote(product, country, regions),
      number: (value: number, digits = 0) =>
        new Intl.NumberFormat(locale, { minimumFractionDigits: digits }).format(value),
      date: (iso: string) =>
        // The Gregorian calendar everywhere, as online stores use it.
        new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeZone: 'UTC',
          calendar: 'gregory',
        }).format(new Date(iso)),
    }
  }, [regions, preference])
}

// A loading screen inside a page also sets the language, and must not undo it on leaving.
let users = 0

/** Puts the page in the shopper's language and direction for as long as the caller is shown. */
export function useDocumentLanguage() {
  const { language } = useRegion()
  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = direction(language)
    users += 1
    return () => {
      users -= 1
      if (users > 0) return
      root.lang = 'en'
      root.dir = 'ltr'
    }
  }, [language])
}
