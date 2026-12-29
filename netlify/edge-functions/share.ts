import { addShareTags, isLinkPreview, readBrand } from '../lib/brand.ts'

declare const Netlify: { env: { get(name: string): string | undefined } }

/** Gives link previews the store's name, text and picture. Everyone else gets the page as it is. */
export default async function share(
  request: Request,
  context: { next(): Promise<Response> },
): Promise<Response | undefined> {
  if (!isLinkPreview(request.headers.get('user-agent') ?? '')) return
  if (Netlify.env.get('VITE_SITE')?.trim().toLowerCase() === 'admin') return
  const brand = await readBrand()
  if (!brand) return

  const response = await context.next()
  if (!response.headers.get('content-type')?.includes('text/html')) return response
  const headers = new Headers(response.headers)
  for (const name of ['content-length', 'content-encoding', 'etag']) headers.delete(name)
  return new Response(addShareTags(await response.text(), brand, request.url), {
    status: response.status,
    headers,
  })
}

export const config = {
  path: '/*',
  excludedPath: ['/assets/*', '/.netlify/*', '/favicon.svg', '/manifest.json', '/brand-icon', '/brand-share'],
  // The store matters more than the preview.
  onError: 'bypass',
}
