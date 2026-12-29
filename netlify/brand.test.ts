import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import brandFiles from './functions/brand'
import { addShareTags, forgetBrand, isLinkPreview, readBrand } from './lib/brand'

const text = (stringValue: string) => ({ stringValue })
const site = (look = {}) => ({
  updateTime: '2026-12-29T10:00:00.5Z',
  fields: {
    name: text('Lotus & "Lane"'),
    tagline: text('Nice <things>'),
    colour: text('#7a1f5c'),
    look: { mapValue: { fields: look } },
  },
})
const database = (body: object, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(body, { status }))
const get = (path: string) => brandFiles(new Request(`https://store.test${path}`))
const PNG = `data:image/png;base64,${btoa('picture')}`

beforeEach(forgetBrand)
afterEach(() => vi.unstubAllEnvs())

it('describes the store to link previews, with nothing left unescaped', async () => {
  database(site({ shareImage: text(PNG) }))
  const page = '<head><meta name="description" content="Old" /></head>'
  const html = addShareTags(page, (await readBrand())!, 'https://store.test/list/6?x=1')
  const document = new DOMParser().parseFromString(html, 'text/html')
  const tag = (name: string) => document.querySelector(`[property="${name}"]`)?.getAttribute('content')
  expect(document.title).toBe('Lotus & "Lane"')
  expect(tag('og:description')).toBe('Nice <things>')
  expect(tag('og:url')).toBe('https://store.test/list/6')
  expect(tag('og:image')).toBe('https://store.test/brand-share?v=202612291000005')
  expect(document.querySelectorAll('meta[name=description]')).toHaveLength(1)
  expect(html).not.toContain('<things>')
})

it('changes the page only for link previews', () => {
  expect(isLinkPreview('WhatsApp/2.23.20')).toBe(true)
  expect(isLinkPreview('Mozilla/5.0 (Linux; Android 15) Chrome/143.0 Mobile Safari/537.36')).toBe(false)
})

it('serves the manifest and pictures, asking the database once', async () => {
  const asked = database(site({ icon: text(PNG), shareImage: text('https://cdn.test/a.jpg') }))
  const manifest = (await (await get('/manifest.json')).json()) as Record<string, unknown>
  expect(manifest).toMatchObject({ name: 'Lotus & "Lane"', theme_color: '#7a1f5c' })
  expect(JSON.stringify(manifest.icons)).toContain('/brand-icon?v=')
  const icon = await get('/brand-icon')
  expect(icon.headers.get('Content-Type')).toBe('image/png')
  expect(await icon.text()).toBe('picture')
  // It is already online, so it is not served from here.
  expect((await get('/brand-share')).status).toBe(404)
  expect(asked).toHaveBeenCalledOnce()
})

it('falls back to the standard look without the database, and on the admin website', async () => {
  const asked = database({}, 500)
  expect(await (await get('/manifest.json')).json()).toMatchObject({ name: 'Store' })
  expect((await get('/brand-icon')).status).toBe(404)
  asked.mockClear()
  vi.stubEnv('VITE_SITE', 'admin')
  expect(await (await get('/manifest.json')).json()).toMatchObject({ name: 'Store' })
  expect(asked).not.toHaveBeenCalled()
})
