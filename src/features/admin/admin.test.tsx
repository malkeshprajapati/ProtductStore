import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Product } from '@/features/products/api'
import { listProducts } from '@/features/store/catalog'
import { readStore, updateStore } from '@/features/store/db'
import { createStore, parseStore, slugify, type StoreData } from '@/features/store/model'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'
import { NO_REFINEMENTS } from '@/features/products/filters'

const product = (id: number, change: Partial<Product> = {}): Product => ({
  id,
  title: `Product ${id}`,
  category: 'beauty',
  price: 100,
  discountPercentage: 10,
  rating: 4,
  thumbnail: `/${id}-thumb.webp`,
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

const original = () =>
  createStore([product(1), product(2), product(3, { category: 'laptops' })], ['beauty', 'laptops'])

const saveStore = (change: Partial<StoreData> = {}) =>
  updateStore((store) => ({ ...store, ...change }), original())

beforeEach(() => {
  setSession(session)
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
      : json({ products: [product(1), product(2), product(3, { category: 'laptops' })], total: 3 }),
  )
})

describe('saved catalogue', () => {
  const list = (store: StoreData, change = {}) =>
    listProducts(store, { ...NO_REFINEMENTS, q: '', category: '', sort: 'featured', ...change }, { country: 'US', language: 'en' }, 0, 10).products.map(
      ({ id }) => id,
    )

  it('leaves out drafts and the products of hidden categories', () => {
    const store = original()
    store.products[0]!.status = 'draft'
    store.categories[1]!.visible = false
    expect(list(store)).toEqual([2])
    expect(list(store, { category: 'laptops' })).toEqual([])
    expect(list(store, { q: 'product' })).toEqual([2])
  })

  it('sorts by the price shoppers pay', () => {
    const store = original()
    store.products[0]!.discountPercentage = 50
    store.products[1]!.price = 60
    expect(list(store, { sort: 'price-asc' })).toEqual([1, 2, 3])
  })

  it('applies concurrent changes on top of each other', async () => {
    const setStock = (id: number) =>
      updateStore(
        (store) => ({
          ...store,
          products: store.products.map((it) => (it.id === id ? { ...it, stock: 0 } : it)),
        }),
        original(),
      )
    await Promise.all([setStock(1), setStock(2)])
    expect((await readStore())!.products.map(({ stock }) => stock)).toEqual([0, 0, 50])
  })

  it('makes slugs in any script', () => {
    expect(slugify("Kids' Toys & Games")).toBe('kids-toys-games')
    expect(slugify('ألعاب الأطفال')).toBe('ألعاب-الأطفال')
    expect(slugify('!!')).toBe('')
  })

  it('reads its own export and rejects anything else', () => {
    const store = original()
    expect(parseStore(JSON.stringify(store))).toEqual(store)
    expect(() => parseStore('nope')).toThrow('not a JSON file')
    expect(() => parseStore('null')).toThrow('not exported from this admin panel')
    store.products[1]!.category = 'missing'
    expect(() => parseStore(JSON.stringify(store))).toThrow('Product 2')
  })
})

it('changes nothing until the first edit', async () => {
  renderApp('/admin')
  expect(await screen.findByRole('link', { name: /Products in the store/ })).toHaveTextContent('3')
  expect(await readStore()).toBeNull()
})

it('shows an edited product to shoppers', async () => {
  const router = renderApp('/admin/products/1')
  const user = userEvent.setup()
  const name = await screen.findByLabelText('Name')
  await user.clear(name)
  await user.type(name, 'Renamed')
  const price = screen.getByLabelText('Price before tax (USD)')
  await user.clear(price)
  await user.type(price, '40')
  await user.click(screen.getByRole('button', { name: 'Save product' }))

  expect(await screen.findByRole('link', { name: 'Renamed' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Saved')
  expect((await readStore())!.products[0]!.thumbnail).toBe('/1-thumb.webp')

  await router.navigate('/list/1')
  expect(await screen.findByRole('heading', { level: 1, name: 'Renamed' })).toBeInTheDocument()
  expect(screen.getByText('$36.00')).toBeInTheDocument()
})

it('withdraws a product that a shopper has already opened', async () => {
  await saveStore()
  const router = renderApp('/list/1')
  expect(await screen.findByRole('heading', { level: 1, name: 'Product 1' })).toBeInTheDocument()
  await router.navigate('/admin/categories')
  await userEvent.click(await screen.findByLabelText('Show Beauty in the store'))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'))
  await router.navigate('/list/1')
  expect(await screen.findByText('Product not found')).toBeInTheDocument()
})

it('creates a draft, refusing a SKU already in use', async () => {
  renderApp('/admin/products/new')
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Name'), 'Brand new')
  await user.selectOptions(screen.getByLabelText('Category'), 'laptops')
  await user.type(screen.getByLabelText('Price before tax (USD)'), '5')
  await user.type(screen.getByLabelText('SKU'), 'SKU-1')
  await user.click(screen.getByRole('button', { name: 'Save product' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('already uses the SKU SKU-1')

  await user.type(screen.getByLabelText('SKU'), '-B')
  await user.click(screen.getByRole('button', { name: 'Save product' }))
  expect(await screen.findByRole('link', { name: 'Brand new' })).toBeInTheDocument()
  expect((await readStore())!.products[0]).toMatchObject({ id: 4, status: 'draft', price: 5 })
})

it('asks before leaving unsaved edits', async () => {
  const router = renderApp('/admin/products/1')
  await userEvent.type(await screen.findByLabelText('Name'), '!')
  await userEvent.click(screen.getByRole('link', { name: 'Inventory' }))
  const dialog = await screen.findByRole('dialog', { name: 'Leave without saving?' })
  expect(router.state.location.pathname).toBe('/admin/products/1')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Leave page' }))
  expect(await screen.findByRole('heading', { name: 'Inventory' })).toBeInTheDocument()
})

it('deletes only the selected products', async () => {
  renderApp('/admin/products')
  await userEvent.click(await screen.findByLabelText('Select Product 2'))
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  const dialog = await screen.findByRole('dialog', { name: 'Delete 1 product?' })
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByText('Product 2')).not.toBeInTheDocument())
  expect((await readStore())!.products.map(({ id }) => id)).toEqual([1, 3])
})

it('saves stock, and ignores an invalid quantity', async () => {
  renderApp('/admin/inventory')
  const stock = await screen.findByLabelText('Stock of Product 1')
  await userEvent.clear(stock)
  await userEvent.type(stock, '-4{Enter}')
  expect(stock).toHaveValue(50)
  await userEvent.clear(stock)
  await userEvent.type(stock, '3{Enter}')
  expect(await screen.findByText('Low Stock')).toBeInTheDocument()
  expect((await readStore())!.products[0]!.stock).toBe(3)
})

it('moves the products of a deleted category', async () => {
  renderApp('/admin/categories')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Beauty' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Delete category' }))
  await waitFor(async () => expect((await readStore())?.categories).toHaveLength(1))
  expect((await readStore())!.products.every(({ category }) => category === 'laptops')).toBe(true)
})

it('publishes home page content', async () => {
  const router = renderApp('/admin/home')
  const user = userEvent.setup()
  await user.click(await screen.findByLabelText('Show at the top of every page'))
  await user.type(screen.getByLabelText('Message'), 'Free delivery today')
  await user.selectOptions(screen.getByLabelText(/Deal products/), 'Product 3')
  await user.click(screen.getByRole('button', { name: 'Save home page' }))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'))

  await router.navigate('/')
  expect(await screen.findByText('Free delivery today')).toBeInTheDocument()
  const deals = (await screen.findByRole('heading', { name: 'Top deals' })).parentElement!
  expect(within(deals).getAllByRole('link').map((link) => link.textContent)).toEqual(['Product 3'])
})

it('keeps every edit when a reset cannot fetch the original', async () => {
  await saveStore({ products: [] })
  mockApi(() => json({ message: 'down' }, 503))
  renderApp('/admin/data')
  await userEvent.click(await screen.findByRole('button', { name: 'Reset store' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Reset' }))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Not saved'))
  expect((await readStore())!.products).toEqual([])
})
