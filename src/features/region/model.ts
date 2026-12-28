export const LANGUAGES = { en: 'English', ar: 'العربية', hi: 'हिन्दी' } as const
export type Language = keyof typeof LANGUAGES
export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && Object.hasOwn(LANGUAGES, value)

/** English is the language the catalogue is written in; the others translate it. */
export const TRANSLATED = ['ar', 'hi'] as const satisfies Language[]
export const direction = (language: Language) => (language === 'ar' ? 'rtl' : 'ltr')

export interface Country {
  /** ISO 3166 code, such as "IN". */
  code: string
  currency: string
  /** Used until the shopper picks a language. */
  language: Language
  enabled: boolean
  tax: { name: string; rate: number; /** Whether shown prices contain it. */ included: boolean }
  /** Round converted and discounted prices to whole amounts. */
  wholePrices: boolean
  /** Amounts are in the country's currency. */
  shipping: { fee: number; freeOver: number | null; minDays: number; maxDays: number }
}

export interface Regions {
  defaultCountry: string
  countries: Country[]
  /** Units of each currency per US dollar. */
  rates: Record<string, number>
  languages: Language[]
}

export interface RegionKey {
  country: string
  language: Language
}

const country = (
  code: string,
  currency: string,
  tax: Country['tax'],
  shipping: Country['shipping'],
  rest: Partial<Country> = {},
): Country => ({
  code,
  currency,
  language: 'en',
  enabled: true,
  tax,
  wholePrices: false,
  shipping,
  ...rest,
})

/** Rates as published on 28 December 2026. Tax and delivery are starting values to review. */
export const DEFAULT_REGIONS: Regions = {
  defaultCountry: 'US',
  countries: [
    country(
      'US',
      'USD',
      { name: 'Sales tax', rate: 0, included: false },
      { fee: 5, freeOver: 50, minDays: 3, maxDays: 5 },
    ),
    country(
      'IN',
      'INR',
      { name: 'GST', rate: 18, included: true },
      { fee: 99, freeOver: 999, minDays: 3, maxDays: 7 },
      { wholePrices: true },
    ),
    country(
      'AE',
      'AED',
      { name: 'VAT', rate: 5, included: true },
      { fee: 15, freeOver: 150, minDays: 1, maxDays: 3 },
    ),
    country(
      'SA',
      'SAR',
      { name: 'VAT', rate: 15, included: true },
      { fee: 20, freeOver: 200, minDays: 2, maxDays: 5 },
      { language: 'ar' },
    ),
    country(
      'GB',
      'GBP',
      { name: 'VAT', rate: 20, included: true },
      { fee: 4, freeOver: 40, minDays: 2, maxDays: 4 },
    ),
    country(
      'SG',
      'SGD',
      { name: 'GST', rate: 9, included: true },
      { fee: 5, freeOver: 60, minDays: 2, maxDays: 4 },
    ),
  ],
  rates: { USD: 1, INR: 93, AED: 3.6725, SAR: 3.75, GBP: 0.782, SGD: 1.2994 },
  languages: ['en', 'ar', 'hi'],
}

export const findCountry = ({ countries, defaultCountry }: Regions, code?: string | null) =>
  countries.find((it) => it.code === code && it.enabled) ??
  countries.find((it) => it.code === defaultCountry) ??
  countries[0]!

const currencyDigits = (currency: string) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits ?? 2

export function roundMoney(
  amount: number,
  { currency, wholePrices }: Pick<Country, 'currency' | 'wholePrices'>,
) {
  const factor = 10 ** currencyDigits(currency)
  const whole = wholePrices ? Math.round(amount) : 0
  // Something cheap must not round down to free.
  return whole || Math.round(amount * factor) / factor
}

interface Priced {
  price: number
  discountPercentage: number
  /** Prices set for particular countries, in their currency and as shoppers see them. */
  prices?: Record<string, number>
}

/** What a product costs in a country. Catalogue prices are in US dollars, before tax. */
export function quote({ price, discountPercentage, prices }: Priced, to: Country, regions: Regions) {
  const tax = to.tax.included ? 1 + to.tax.rate / 100 : 1
  const list = prices?.[to.code] ?? roundMoney(price * (regions.rates[to.currency] ?? 1) * tax, to)
  const sale =
    discountPercentage > 0 ? roundMoney((list * (100 - discountPercentage)) / 100, to) : list
  return { list, sale }
}

export const formatMoney = (
  amount: number,
  { code, currency, wholePrices }: Pick<Country, 'code' | 'currency' | 'wholePrices'>,
  language: Language,
) =>
  new Intl.NumberFormat(`${language}-${code}`, {
    style: 'currency',
    currency,
    trailingZeroDisplay: wholePrices ? 'stripIfInteger' : 'auto',
  }).format(amount)

export const countryName = (code: string, language: Language = 'en') =>
  new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? code
