import { pictureUrl, readBrand } from '../lib/brand.ts'

const headers = { 'Cache-Control': 'public, max-age=300' }
const STANDARD = [{ src: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' }]

/**
 * Serves the branding to what cannot read the database: the manifest, for a phone's home screen,
 * and the icon and shared picture, which are kept as data.
 */
export default async function brandFiles(request: Request): Promise<Response> {
  const { origin, pathname } = new URL(request.url)
  // The admin panel is not the store, and keeps its own look.
  const brand = process.env.VITE_SITE?.trim().toLowerCase() === 'admin' ? null : await readBrand()

  if (pathname.endsWith('/manifest.json')) {
    const icon = brand && pictureUrl(brand.icon, '/brand-icon', origin, brand.version)
    return Response.json(
      {
        name: brand?.name || 'Store',
        short_name: brand?.name || 'Store',
        icons: icon ? [{ src: icon, sizes: 'any' }] : STANDARD,
        start_url: '/',
        display: 'standalone',
        theme_color: brand?.colour || '#1a5fbe',
        background_color: '#ffffff',
      },
      { headers },
    )
  }

  const picture = pathname.endsWith('/brand-icon') ? brand?.icon : brand?.image
  const [, type, data] = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(picture ?? '') ?? []
  if (!type || !data) return new Response(null, { status: 404, headers })
  return new Response(Buffer.from(data, 'base64'), {
    headers: { ...headers, 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' },
  })
}

export const config = { path: ['/manifest.json', '/brand-icon', '/brand-share'] }
