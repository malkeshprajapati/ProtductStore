import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product } from '@/features/products/api'
import { listProducts } from '@/features/store/catalog'
import { readStore, updateStore } from '@/features/store/db'
import { createStore, parseStore, type StoreData } from '@/features/store/model'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'
import { translate } from './messages'
import { DEFAULT_REGIONS, findCountry, formatMoney, quote } from './model'
import { setPreference } from './preference'
import { NO_REFINEMENTS } from '@/features/products/filters'

const product = (id: number, change: Partial<Product> = {}): Product => ({
  id,
  title: `Product ${id}`,
  category: 'beauty',
  price: 100,
  discountPercentage: 10,
  rating: 4,
  thumbnail: `/${id}.webp`,
  description: 'A product.',
  stock: 50,
  sku: `SKU-${id}`,
  weight: 1,
  dimensions: { width: 1, height: 1, depth: 1 },
  warrantyInformation: '1 year warranty',
  shippingInformation: 'Ships in 1 week',
  availabilityStatus: 'In Stock',
  returnPolicy: 'No return policy',
  minimumOrderQuantity: 1,
  reviews: [],
  images: [`/${id}.webp`],
  meta: { qrCode: '/qr.png' },
  ...change,
})

const original = () => createStore([product(1), product(2, { price: 50 })], ['beauty', 'laptops'])
const saveStore = (change: (store: StoreData) => StoreData = (store) => store) =>
  updateStore(change, original())
const country = (code: string) => findCountry(DEFAULT_REGIONS, code)

beforeEach(() => {
  setSession(session)
  setPreference({ country: undefined, language: undefined })
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
  }
  mockApi((url) =>
    url.pathname.endsWith('/categories')
      ? json([{ slug: 'beauty' }, { slug: 'laptops' }])
      : json({ products: original().products, total: 2, skip: 0 }),
  )
})

describe('prices', () => {
  it('converts, adds tax where it is shown, and rounds', () => {
    const item = { price: 100, discountPercentage: 10 }
    expect(quote(item, country('US'), DEFAULT_REGIONS)).toEqual({ list: 100, sale: 90 })
    // 100 × 93 × 1.18
    expect(quote(item, country('IN'), DEFAULT_REGIONS)).toEqual({ list: 10974, sale: 9877 })
    // 100 × 3.6725 × 1.05
    expect(quote(item, country('AE'), DEFAULT_REGIONS)).toEqual({ list: 385.61, sale: 347.05 })
  })

  it('takes a price set for the country as it is', () => {
    const item = { price: 100, discountPercentage: 0, prices: { IN: 7999.5 } }
    expect(quote(item, country('IN'), DEFAULT_REGIONS).sale).toBe(7999.5)
    expect(quote(item, country('US'), DEFAULT_REGIONS).sale).toBe(100)
  })

  it('never rounds something cheap to free, and follows the currency’s decimals', () => {
    const cheap = { price: 0.4, discountPercentage: 0 }
    const whole = { ...country('US'), wholePrices: true }
    expect(quote(cheap, whole, DEFAULT_REGIONS).sale).toBe(0.4)
    const japan = { ...country('US'), code: 'JP', currency: 'JPY' }
    const regions = { ...DEFAULT_REGIONS, rates: { JPY: 150.7 } }
    expect(quote({ price: 1, discountPercentage: 0 }, japan, regions).sale).toBe(151)
  })

  it('formats for the country', () => {
    expect(formatMoney(123456, country('IN'), 'en')).toBe('₹1,23,456')
  })
})

it('uses the right plural', () => {
  const count = (n: number) => translate('ar', 'ar-AE', 'productCount', { n })
  expect([count(1), count(2), count(3), count(11)]).toEqual([
    'منتج واحد',
    'منتجان',
    '3 منتجات',
    '11 منتجًا',
  ])
})

describe('saved data', () => {
  it('upgrades what the first version exported', () => {
    const { products, categories, home } = original()
    const old = { version: 1, products, categories, home }
    expect(parseStore(JSON.stringify(old))).toEqual(original())
  })

  it('rejects countries it could not price', () => {
    const store = original()
    const broken = { ...store, regions: { ...store.regions, rates: { USD: 1 } } }
    expect(() => parseStore(JSON.stringify(broken))).toThrow('countries')
  })

  it('sorts by each country’s own prices, and leaves out what it does not sell', () => {
    const store = original()
    store.products[0]!.prices = { IN: 10 }
    const ids = (code: string) =>
      listProducts(
        store,
        { ...NO_REFINEMENTS, q: '', category: '', sort: 'price-asc' },
        { country: code, language: 'en' },
        0,
        10,
      ).products.map(({ id }) => id)
    expect(ids('IN')).toEqual([1, 2])
    expect(ids('US')).toEqual([2, 1])
    store.products[1]!.unavailableIn = ['IN']
    expect(ids('IN')).toEqual([1])
  })
})

describe('storefront', () => {
  it('starts in the country the browser suggests', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-CA', 'en-IN'])
    await saveStore()
    renderApp('/list/1')
    expect(await screen.findByText('₹9,877')).toBeInTheDocument()
    expect(screen.getByText('Includes 18% GST')).toBeInTheDocument()
    expect(screen.getByText(/Free delivery to India/)).toBeInTheDocument()
  })

  it('switches country and language, and turns the page around for Arabic', async () => {
    await saveStore((store) => ({
      ...store,
      products: store.products.map((it) => ({ ...it, translations: { ar: { title: 'منتج' } } })),
    }))
    const router = renderApp('/list/1')
    expect(await screen.findByText('$90.00')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Country'), 'SA')

    // Saudi Arabia starts in Arabic.
    expect(await screen.findByRole('heading', { level: 1, name: 'منتج' })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    await userEvent.selectOptions(screen.getByLabelText('اللغة'), 'en')
    expect(await screen.findByRole('heading', { level: 1, name: 'Product 1' })).toBeInTheDocument()

    // The admin panel is always in English.
    await act(() => router.navigate('/admin'))
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
  })

  it('says when a product is not sold in the country', async () => {
    setPreference({ country: 'IN' })
    await saveStore((store) => ({
      ...store,
      products: store.products.map((it) => ({ ...it, unavailableIn: ['IN'] })),
    }))
    renderApp('/list/1')
    expect(await screen.findByText('Not available in India')).toBeInTheDocument()
  })

  it('falls back to the default when the chosen country closes', async () => {
    setPreference({ country: 'IN' })
    await saveStore(({ regions, ...store }) => ({
      ...store,
      regions: {
        ...regions,
        countries: regions.countries.map((it) => (it.code === 'IN' ? { ...it, enabled: false } : it)),
      },
    }))
    renderApp('/list/1')
    expect(await screen.findByText('$90.00')).toBeInTheDocument()
  })
})

describe('admin', () => {
  it('adds a country', async () => {
    renderApp('/admin/countries/new')
    const user = userEvent.setup()
    await user.selectOptions(await screen.findByLabelText('Country'), 'JP')
    await user.selectOptions(screen.getByLabelText('Currency'), 'JPY')
    await user.type(screen.getByLabelText('US$1 in JPY'), '150')
    await user.click(screen.getByRole('button', { name: 'Save country' }))
    const row = (await screen.findByRole('link', { name: 'Japan' })).closest('tr')!
    expect(within(row).getByText('¥15,000')).toBeInTheDocument()
  })

  it('drops a country’s own prices when its currency changes', async () => {
    await saveStore((store) => ({
      ...store,
      products: store.products.map((it) => ({ ...it, prices: { IN: 5, AE: 6 } })),
    }))
    renderApp('/admin/countries/IN')
    await userEvent.selectOptions(await screen.findByLabelText('Currency'), 'USD')
    expect(screen.getByRole('alert')).toHaveTextContent('INR prices set for 2 products')
    await userEvent.click(screen.getByRole('button', { name: 'Save country' }))
    expect(await screen.findByRole('heading', { name: 'Countries' })).toBeInTheDocument()
    expect((await readStore())!.products[0]!.prices).toEqual({ AE: 6 })
  })

  it('sets a product’s price, availability and name by country', async () => {
    renderApp('/admin/products/1')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Price in India (INR)'), '7999')
    await user.click(screen.getByLabelText('Sell in Singapore'))
    await user.type(screen.getByLabelText('Name in हिन्दी'), 'उत्पाद')
    await user.click(screen.getByRole('button', { name: 'Save product' }))
    expect(await screen.findByRole('heading', { name: 'Products' })).toBeInTheDocument()
    expect((await readStore())!.products[0]).toMatchObject({
      prices: { IN: 7999 },
      unavailableIn: ['SG'],
      translations: { hi: { title: 'उत्पाद' } },
    })
  })

  it('translates categories and the home page', async () => {
    const router = renderApp('/admin/translations?language=hi')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Beauty'), 'सौंदर्य')
    await user.type(screen.getByLabelText(/^Deals heading/), 'आज के ऑफ़र')
    await user.click(screen.getByRole('button', { name: 'Save translations' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'))

    setPreference({ language: 'hi' })
    await act(() => router.navigate('/'))
    expect(await screen.findByRole('heading', { name: 'आज के ऑफ़र' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'श्रेणियाँ' })
    expect(await within(nav).findByRole('link', { name: 'सौंदर्य' })).toBeInTheDocument()
    // Not translated by the owner, so the built-in name is used.
    expect(within(nav).getByRole('link', { name: 'लैपटॉप' })).toBeInTheDocument()
  })
})
