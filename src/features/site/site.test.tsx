import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { readStore, updateStore } from '@/features/store/db'
import { createStore, parseStore } from '@/features/store/model'
import { setPreference } from '@/features/region/preference'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'
import {
  contrastWithWhite,
  DEFAULT_SITE,
  hasBlanks,
  isSafeLink,
  MIN_CONTRAST,
  type Site,
} from './model'
import { THEMES } from './themes'

const start = () => createStore([], ['beauty'])
const saveSite = (change: Partial<Site>) =>
  updateStore((store) => ({ ...store, site: { ...DEFAULT_SITE, ...change } }), start())
const page = { slug: 'about', title: 'About us', body: 'Hello', visible: true }

beforeEach(async () => {
  mockApi(() => json({ message: 'not found' }, 404))
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true
  }
  await updateStore((it) => it, start())
  return () => setPreference({ language: undefined })
})

describe('checks', () => {
  it('accepts only links that are safe to follow', () => {
    for (const url of ['https://a.com/x?y=1', 'mailto:a@b.c', 'tel:+15550100', '/orders', '/']) {
      expect(isSafeLink(url), url).toBe(true)
    }
    const unsafe = ['javascript:alert(1)', ' javascript:x', 'data:text/html,x', '//evil.com', '/\\evil.com', 'a.com', 'https://', '']
    for (const url of unsafe) expect(isSafeLink(url), url).toBe(false)
  })

  it('measures contrast, and finds what is still to be filled in', () => {
    expect(contrastWithWhite('#000000')).toBeCloseTo(21)
    expect(contrastWithWhite('#ffffff')).toBeCloseTo(1)
    expect(hasBlanks('Call [your number]')).toBe(true)
    expect(hasBlanks('See [My orders](/orders)')).toBe(false)
  })

  it('offers only themes on which white text can be read', () => {
    for (const { name, colour, darkColour } of THEMES) {
      expect(contrastWithWhite(colour), name).toBeGreaterThan(MIN_CONTRAST)
      expect(contrastWithWhite(darkColour), name).toBeGreaterThan(MIN_CONTRAST)
    }
  })

  it('refuses an imported file with an unsafe link, and accepts one without branding', () => {
    const file = (site?: unknown) => JSON.stringify({ ...start(), site })
    expect(parseStore(file()).site).toBeUndefined()
    expect(parseStore(file(DEFAULT_SITE)).site).toEqual(DEFAULT_SITE)
    expect(parseStore(file({ ...DEFAULT_SITE, look: { font: 'modern' } })).site!.look).toEqual({ font: 'modern' })
    for (const look of [{ font: 'comic' }, { icon: 'javascript:alert(1)' }]) {
      expect(() => parseStore(file({ ...DEFAULT_SITE, look }))).toThrow('branding or pages')
    }
    const links = [{ label: 'x', url: 'javascript:alert(1)' }]
    expect(() => parseStore(file({ ...DEFAULT_SITE, links }))).toThrow('branding or pages')
  })
})

it('shows the owner’s name, colours, footer and pages', async () => {
  await saveSite({
    name: 'Lotus',
    colour: '#7a1f5c',
    email: 'hi@lotus.test',
    links: [
      { label: 'Instagram', url: 'https://instagram.com/lotus' },
      { label: 'Bad', url: 'javascript:alert(1)' },
    ],
    pages: [
      {
        ...page,
        body: '## Story\nWe **care**.\n\n- One\n- Two\n\n[Orders](/orders) [bad](javascript:x) <b>raw</b>',
        translations: { hi: { title: 'हमारे बारे में' } },
      },
      { ...page, slug: 'secret', title: 'Secret', visible: false },
    ],
  })
  const router = renderApp('/cart')
  const footer = within(await screen.findByRole('contentinfo'))
  expect(document.title).toBe('Cart · Lotus')
  expect(document.documentElement.style.getPropertyValue('--color-brand')).toBe('#7a1f5c')
  expect(footer.getByRole('link', { name: 'hi@lotus.test' })).toHaveAttribute('href', 'mailto:hi@lotus.test')
  expect(footer.getByRole('link', { name: 'Instagram' })).toBeInTheDocument()
  expect(footer.queryByText('Bad')).not.toBeInTheDocument()
  expect(footer.queryByText('Secret')).not.toBeInTheDocument()

  await userEvent.click(footer.getByRole('link', { name: 'About us' }))
  const main = within(screen.getByRole('main'))
  expect(await main.findByRole('heading', { level: 1, name: 'About us' })).toBeInTheDocument()
  expect(main.getByRole('heading', { level: 2, name: 'Story' })).toBeInTheDocument()
  expect(main.getAllByRole('listitem').map((it) => it.textContent)).toEqual(['One', 'Two'])
  expect(main.getAllByRole('link').map((it) => it.getAttribute('href'))).toEqual(['/orders'])
  expect(main.getByText(/<b>raw<\/b>/)).toBeInTheDocument()

  await router.navigate('/pages/secret')
  expect(await main.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
})

it('shows the owner’s style, and takes it away in the admin panel', async () => {
  document.head.innerHTML = '<link rel="icon" href="/favicon.svg" type="image/svg+xml">'
  const look = { shape: 'square', font: 'classic', header: 'coloured', footer: 'simple', icon: 'https://a.test/i.png', darkLogo: 'https://a.test/light.png' } as const
  await saveSite({ name: 'Lotus', logo: 'https://a.test/logo.png', showName: false, look })
  setSession(session)
  const router = renderApp('/cart')
  const footer = within(await screen.findByRole('contentinfo'))
  const root = document.documentElement.style
  expect(root.getPropertyValue('--radius-pill')).toBe('2px')
  expect(root.getPropertyValue('--font-sans')).toContain('Noto Serif')
  expect(document.querySelector('link[rel=icon]')).toHaveAttribute('href', 'https://a.test/i.png')
  expect(within(screen.getByRole('banner')).getByAltText('Lotus')).toHaveAttribute('src', look.darkLogo)
  expect(footer.getByAltText('Lotus')).toHaveAttribute('src', 'https://a.test/logo.png')
  expect(footer.queryByRole('link', { name: 'My orders' })).not.toBeInTheDocument()

  await act(() => router.navigate('/admin/branding'))
  await screen.findByLabelText('Store name')
  expect(root.getPropertyValue('--radius-pill')).toBe('')
  expect(document.querySelector('link[rel=icon]')).toHaveAttribute('href', '/favicon.svg')
})

it('shows one outline of the page, and nothing else, until the store is known', async () => {
  await saveSite({ name: 'Lotus' })
  renderApp('/cart')
  expect(screen.getAllByRole('status', { name: 'Loading…' })).toHaveLength(1)
  expect(screen.queryByText('Store')).not.toBeInTheDocument()
  expect(await screen.findByRole('contentinfo')).toBeInTheDocument()
  expect(screen.queryByRole('status', { name: 'Loading…' })).not.toBeInTheDocument()
})

it('keeps the page in place when the language changes', async () => {
  await saveSite({ taglineTranslations: { hi: 'सब कुछ' } })
  renderApp('/cart')
  const footer = await screen.findByRole('contentinfo')
  act(() => setPreference({ language: 'hi' }))
  expect(screen.getByRole('contentinfo')).toBe(footer)
  expect(footer).toHaveTextContent('सब कुछ')
})

describe('the admin panel', () => {
  beforeEach(() => setSession(session))

  it('changes the branding, and refuses pale colours and unsafe links', async () => {
    await saveSite({ pages: [page] })
    renderApp('/admin/branding')
    const user = userEvent.setup()
    const name = await screen.findByLabelText('Store name')
    await user.clear(name)
    await user.type(name, 'Lotus')
    await user.click(screen.getByRole('button', { name: 'Add link' }))
    await user.type(screen.getByLabelText('Name of link 1'), 'Instagram')
    await user.type(screen.getByLabelText('Address of link 1'), 'javascript:alert(1)')
    await user.click(screen.getByRole('button', { name: 'Save branding' }))
    expect(screen.getByRole('alert')).toHaveTextContent('full address')

    await user.clear(screen.getByLabelText('Address of link 1'))
    await user.type(screen.getByLabelText('Address of link 1'), 'instagram.com/lotus')
    await user.click(screen.getByRole('button', { name: 'Save branding' }))
    await waitFor(async () => expect((await readStore())?.site?.name).toBe('Lotus'))
    const store = (await readStore())!
    expect(store.site!.links).toEqual([{ label: 'Instagram', url: 'https://instagram.com/lotus' }])
    expect(store.site!.pages).toEqual([page])
    expect(store.activity[0]!.text).toBe('Changed the branding: name, links')
  })

  it('applies a theme and a style, and says what changed', async () => {
    await saveSite({ name: 'Lotus' })
    renderApp('/admin/branding')
    const user = userEvent.setup()
    expect(await screen.findByRole('button', { name: 'Ocean' })).toBePressed()
    await user.click(screen.getByRole('button', { name: 'Graphite' }))
    expect(screen.getByRole('button', { name: 'Graphite' })).toBePressed()
    expect(screen.getByRole('button', { name: 'Ocean' })).not.toBePressed()
    expect(screen.getByLabelText('Main colour')).toHaveValue('#333f4d')
    expect(screen.getByRole('radio', { name: 'Square' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'Soft' }))
    expect(screen.getByRole('button', { name: 'Graphite' })).not.toBePressed()
    await user.type(screen.getByLabelText('Or the icon’s address'), 'nonsense')
    await user.click(screen.getByRole('button', { name: 'Save branding' }))
    expect(screen.getByRole('alert')).toHaveTextContent('https://')

    await user.clear(screen.getByLabelText('Or the icon’s address'))
    await user.click(screen.getByRole('button', { name: 'Save branding' }))
    await waitFor(async () => expect((await readStore())?.site?.look?.shape).toBe('soft'))
    const { site, activity } = (await readStore())!
    expect(site).toMatchObject({ name: 'Lotus', colour: '#333f4d', look: { header: 'centred' } })
    expect(activity[0]!.text).toBe(
      'Changed the branding: colour, dark colour, font, corners, header, footer',
    )
  })

  it('writes a page from an outline, but does not show it with blanks', async () => {
    renderApp('/admin/pages')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('link', { name: 'About us' }))
    await user.click(await screen.findByLabelText('Show in the store'))
    await user.click(screen.getByRole('button', { name: 'Save page' }))
    expect(screen.getByRole('alert')).toHaveTextContent('[brackets]')

    await user.clear(screen.getByLabelText('Text'))
    await user.type(screen.getByLabelText('Text'), 'We sell good things.')
    await user.click(screen.getByRole('button', { name: 'Save page' }))
    expect(await screen.findByText('Visible')).toBeInTheDocument()
    const store = (await readStore())!
    expect(store.site!.pages[0]).toMatchObject({ slug: 'about', visible: true, body: 'We sell good things.' })
    expect(store.activity[0]!.text).toBe('Added page “About us”')
  })
})
