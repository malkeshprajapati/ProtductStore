import { isLanguage, type Language } from '@/features/region/model'
import {
  DEFAULT_LOOK,
  FONT_IDS,
  FONTS,
  FOOTERS,
  HEADERS,
  oneOf,
  SHAPES,
  shapeStyle,
  type Look,
  type Variables,
} from './look'

export interface SiteLink {
  label: string
  url: string
}

/** A page the owner writes, such as About or Returns. RichText says how `body` is laid out. */
export interface SitePage {
  slug: string
  title: string
  body: string
  /** Whether it is in the footer and can be opened. */
  visible: boolean
  translations?: Partial<Record<Language, { title?: string; body?: string }>>
}

/** What makes the store the owner's: its name, look, footer and pages. */
export interface Site {
  name: string
  /** A picture's address or data. Empty for the standard one. */
  logo: string
  /** Turned off when the logo already says the name. */
  showName: boolean
  /** Buttons and links. */
  colour: string
  /** Text, and the background of the footer and banner. */
  darkColour: string
  tagline: string
  taglineTranslations: Partial<Record<Language, string>>
  email: string
  phone: string
  address: string
  links: SiteLink[]
  pages: SitePage[]
  /** Read it with `lookOf`; missing until it is changed. */
  look?: Partial<Look>
}

export const lookOf = ({ look }: Pick<Site, 'look'>): Look => ({ ...DEFAULT_LOOK, ...look })

export const DEFAULT_SITE: Site = {
  name: 'Store',
  logo: '',
  showName: true,
  colour: '#1a5fbe',
  darkColour: '#0d1b2a',
  tagline: 'Everything you love, in one store.',
  taglineTranslations: {},
  email: '',
  phone: '',
  address: '',
  links: [],
  pages: [],
}

export const PAGES_LIMIT = 20
export const LINKS_LIMIT = 12

/** Whether a link may be shown: another website, an email or phone link, or a page of the store. */
export const isSafeLink = (url: string) =>
  /^(https?:\/\/[^\s/]+|mailto:[^\s]+|tel:[+\d]|\/(?![/\\]))[^\s]*$/i.test(url)

export const isPicture = (url: string) =>
  url === '' || /^https?:\/\/[^\s]+$/i.test(url) || /^data:image\/(webp|png|jpeg);base64,/.test(url)

/** People paste addresses without the start: "instagram.com/me". */
export const completeLink = (url: string) =>
  /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(url) ? `https://${url}` : url

export const isColour = (value: unknown) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

/** How clearly white text stands out on a colour, from 1 to 21. */
export function contrastWithWhite(colour: string) {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const part = parseInt(colour.slice(at, at + 2), 16) / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05)
}
/** The least that is comfortable to read. */
export const MIN_CONTRAST = 4.5

/** Text still to be filled in, as in "[your address]". A link's text is followed by "(". */
export const hasBlanks = (text: string) => /\[[^\]\n]+\](?!\()/.test(text)

const isText = (value: unknown) => value === undefined || typeof value === 'string'
const isTranslations = (value: unknown, test: (item: unknown) => boolean) =>
  typeof value === 'object' &&
  value !== null &&
  Object.entries(value).every(([language, item]) => isLanguage(language) && test(item))

function isLook(value: unknown) {
  if (typeof value !== 'object' || value === null) return false
  const look = lookOf({ look: value })
  const pictures = [look.icon, look.darkLogo, look.loginImage, look.shareImage]
  return (
    pictures.every((it) => typeof it === 'string' && isPicture(it)) &&
    [look.shareTitle, look.shareText].every((it) => typeof it === 'string') &&
    oneOf(FONT_IDS, look.font) &&
    oneOf(SHAPES, look.shape) &&
    oneOf(HEADERS, look.header) &&
    oneOf(FOOTERS, look.footer)
  )
}

/** Checks what an imported file says. */
export function isSite(value: unknown): value is Site {
  const site = value as Site | null
  if (typeof site !== 'object' || site === null) return false
  const texts = [site.name, site.logo, site.tagline, site.email, site.phone, site.address]
  return (
    texts.every((text) => typeof text === 'string') &&
    site.name !== '' &&
    typeof site.showName === 'boolean' &&
    isPicture(site.logo) &&
    (site.look === undefined || isLook(site.look)) &&
    isColour(site.colour) &&
    isColour(site.darkColour) &&
    isTranslations(site.taglineTranslations, isText) &&
    Array.isArray(site.links) &&
    site.links.every((it) => typeof it?.label === 'string' && isSafeLink(String(it.url))) &&
    Array.isArray(site.pages) &&
    site.pages.every(
      (page) =>
        [page?.slug, page?.title, page?.body].every((text) => typeof text === 'string') &&
        page.slug !== '' &&
        typeof page.visible === 'boolean' &&
        (page.translations === undefined ||
          isTranslations(
            page.translations,
            (it) =>
              typeof it === 'object' && it !== null && Object.values(it).every(isText),
          )),
    ) &&
    new Set(site.pages.map(({ slug }) => slug)).size === site.pages.length
  )
}

export function localizePage(page: SitePage, language: Language): SitePage {
  const text = page.translations?.[language]
  return { ...page, title: text?.title || page.title, body: text?.body || page.body }
}

/** Sets the store's colours, font and corners wherever the result is used as a style. */
export function brandStyle(site: Pick<Site, 'colour' | 'darkColour' | 'look'>) {
  const { colour, darkColour } = site
  const { font, shape } = lookOf(site)
  const style: Variables = shapeStyle(shape)
  if (font !== DEFAULT_LOOK.font) style['--font-sans'] = FONTS[font].family
  if (colour !== DEFAULT_SITE.colour) {
    style['--color-brand'] = colour
    style['--color-brand-dark'] = `color-mix(in srgb, ${colour} 80%, black)`
    style['--color-brand-soft'] = `color-mix(in srgb, ${colour} 8%, white)`
  }
  if (darkColour !== DEFAULT_SITE.darkColour) style['--color-ink'] = darkColour
  return style
}
