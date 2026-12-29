import { LIVE_CONFIG } from '../../src/lib/firebase-config.ts'

/** What other websites, and a phone's home screen, need to know of the store. */
export interface Brand {
  name: string
  text: string
  title: string
  colour: string
  /** Pictures are an address or data. Empty for none. */
  icon: string
  image: string
  /** Changes whenever the branding is saved, so that kept copies are replaced. */
  version: string
}

type Value = { stringValue?: string; mapValue?: { fields?: Fields } }
type Fields = Record<string, Value>

const FIELDS = ['name', 'tagline', 'colour', 'logo', 'look.icon', 'look.shareTitle', 'look.shareText', 'look.shareImage']
const FRESH_FOR = 5 * 60_000
let kept: { brand: Brand; at: number } | undefined

/** Reads the public branding, or null when it cannot. Asks at most once in five minutes. */
export async function readBrand(database = 'https://firestore.googleapis.com', now = Date.now()) {
  if (kept && now - kept.at < FRESH_FOR) return kept.brand
  try {
    const address = `${database}/v1/projects/${LIVE_CONFIG.projectId}/databases/(default)/documents/settings/site`
    const mask = FIELDS.map((field) => `mask.fieldPaths=${field}`).join('&')
    const response = await fetch(`${address}?${mask}`, { signal: AbortSignal.timeout(3000) })
    if (!response.ok) return null
    const { fields = {}, updateTime = '' } = (await response.json()) as {
      fields?: Fields
      updateTime?: string
    }
    const look = fields.look?.mapValue?.fields ?? {}
    const text = (value?: Value) => value?.stringValue ?? ''
    const brand: Brand = {
      name: text(fields.name),
      title: text(look.shareTitle) || text(fields.name),
      text: text(look.shareText) || text(fields.tagline),
      colour: text(fields.colour),
      icon: text(look.icon) || text(fields.logo),
      image: text(look.shareImage),
      version: updateTime.replace(/\D/g, ''),
    }
    if (!brand.name) return null
    kept = { brand, at: now }
    return brand
  } catch {
    return null
  }
}

/** For tests. */
export const forgetBrand = () => void (kept = undefined)

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`)

/** Where a picture can be fetched. One kept as data is served by functions/brand.ts. */
export const pictureUrl = (picture: string, path: string, origin: string, version: string) =>
  picture.startsWith('data:') ? `${origin}${path}?v=${version}` : picture

/** Puts the tags that WhatsApp, Facebook and others read into the page. */
export function addShareTags(html: string, brand: Brand, address: string) {
  const { origin, pathname } = new URL(address)
  const image = pictureUrl(brand.image, '/brand-share', origin, brand.version)
  const tags = [
    ['og:type', 'website'],
    ['og:site_name', brand.name],
    ['og:title', brand.title],
    ['og:description', brand.text],
    ['og:url', origin + pathname],
    ['og:image', image],
    ['twitter:card', image ? 'summary_large_image' : 'summary'],
  ]
    .filter(([, content]) => content)
    .map(([property, content]) => `<meta property="${property}" content="${escape(content!)}" />`)
  return html
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escape(brand.text)}" />`)
    .replace('</head>', () => `<title>${escape(brand.title)}</title>${tags.join('')}</head>`)
}

/** What fetches a page only to show a preview of a link to it. They do not run the app. */
export const isLinkPreview = (agent: string) =>
  /facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|slackbot|telegrambot|discordbot|pinterest|skypeuripreview|redditbot|applebot|googlebot|bingbot/i.test(
    agent,
  )
