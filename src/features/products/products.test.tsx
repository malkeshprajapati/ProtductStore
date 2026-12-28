import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'
import { inCurrency, NO_REFINEMENTS, readFilters, writeFilters } from './filters'
import { salePrice } from './pricing'

const summary = (id: number, title = `Product ${id}`) => ({
  id,
  title,
  category: 'beauty',
  price: 100,
  discountPercentage: 10,
  rating: 4.2,
  thumbnail: '/thumb.webp',
})

/** The home page's merchandising request, as opposed to a page of the list. */
const isShowcase = (url: URL) => !url.searchParams.has('skip')

beforeEach(() => setSession(session))

describe('filters', () => {
  it('round-trips through the URL', () => {
    const filters = {
      ...NO_REFINEMENTS,
      q: '',
      category: 'beauty',
      sort: 'price-asc',
      brands: ['A & B', 'C'],
      min: 5,
      max: 20.5,
      currency: 'USD',
      rating: 4,
      inStock: true,
    } as const
    expect(readFilters(writeFilters({ ...filters, brands: [...filters.brands] }))).toEqual(filters)
  })

  it('makes sense of a mistyped address, and leaves out foreign prices', () => {
    const filters = readFilters(new URLSearchParams('min=30&max=9&currency=INR&rating=99&stock=x'))
    expect(filters).toMatchObject({ min: 9, max: 30, rating: 0, inStock: false })
    expect(readFilters(new URLSearchParams('min=-1&max=abc'))).toMatchObject(NO_REFINEMENTS)
    expect(inCurrency(filters, 'INR')).toBe(filters)
    expect(inCurrency(filters, 'USD')).toMatchObject({ min: undefined, max: undefined })
  })

  it('ignores an unknown sort and drops the category while searching', () => {
    expect(readFilters(new URLSearchParams('q=a&category=beauty&sort=toString'))).toEqual({
      ...NO_REFINEMENTS,
      q: 'a',
      category: '',
      sort: 'featured',
    })
  })
})

it('rounds sale prices to the cent', () => {
  expect(salePrice(9.99, 10.48)).toBe(8.94)
  expect(salePrice(50, 0)).toBe(50)
})

describe('catalogue', () => {
  it('loads further pages without repeating the first', async () => {
    const skips: (string | null)[] = []
    mockApi((url) => {
      if (url.pathname.endsWith('/categories')) return json([])
      if (isShowcase(url)) return json({ products: [], total: 0, skip: 0 })
      const skip = url.searchParams.get('skip')
      skips.push(skip)
      return json({ products: [summary(skip === '0' ? 1 : 2)], total: 2, skip: Number(skip) })
    })
    renderApp()

    expect(await screen.findByText('Product 1')).toBeInTheDocument()
    expect(screen.getByText('$90.00')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Product 2')).toBeInTheDocument()
    expect(screen.getByText('Product 1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    expect(skips).toEqual(['0', '1'])
  })

  it('searches as you type and stores the search in the URL', async () => {
    mockApi((url) => {
      if (url.pathname.endsWith('/categories')) return json([])
      const q = url.searchParams.get('q')
      return json({ products: [summary(1, q ? `Match ${q}` : 'Default')], total: 1, skip: 0 })
    })
    const router = renderApp()
    await userEvent.type(await screen.findByRole('searchbox'), 'phone')

    expect(await screen.findByText('Match phone')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?q=phone')
  })

  it('offers a way out of an empty result', async () => {
    mockApi((url) =>
      url.pathname.endsWith('/categories')
        ? json([])
        : json({ products: [], total: 0, skip: 0 }),
    )
    const router = renderApp('/?q=zzz')
    await userEvent.click(await screen.findByRole('button', { name: 'Show all products' }))
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })
})

it('merchandises the home page from the catalogue, and only there', async () => {
  mockApi((url) => {
    if (url.pathname.endsWith('/categories')) return json([{ slug: 'womens-bags', name: 'Bags' }])
    return json({
      products: isShowcase(url)
        ? [
            { ...summary(1, 'Small deal'), category: 'womens-bags' },
            { ...summary(2, 'Big deal'), category: 'womens-bags', discountPercentage: 19.8 },
          ]
        : [],
      total: 0,
      skip: 0,
    })
  })
  const router = renderApp()

  expect(await screen.findByText(/savings of up to 20%/)).toBeInTheDocument()
  const deals = screen.getByRole('heading', { name: 'Top deals' }).parentElement!
  expect(within(deals).getAllByRole('link').map((link) => link.textContent)).toEqual([
    'Big deal',
    'Small deal',
  ])

  const nav = screen.getByRole('navigation', { name: 'Categories' })
  await userEvent.click(within(nav).getByRole('link', { name: "Women's Bags" }))
  expect(await screen.findByRole('heading', { level: 1, name: "Women's Bags" })).toBeInTheDocument()
  expect(router.state.location.search).toBe('?category=womens-bags')
  expect(screen.queryByText('Top deals', { selector: 'h2' })).not.toBeInTheDocument()
})

it('searches from a product page', async () => {
  mockApi((url) => {
    if (url.pathname.endsWith('/categories')) return json([])
    if (url.pathname.endsWith('/products/search')) {
      return json({ products: [summary(1, 'Found')], total: 1, skip: 0 })
    }
    return json({ message: 'not found' }, 404)
  })
  const router = renderApp('/list/7')
  await userEvent.type(await screen.findByRole('searchbox'), 'phone{Enter}')

  expect(await screen.findByText('Found')).toBeInTheDocument()
  expect(router.state.location).toMatchObject({ pathname: '/', search: '?q=phone' })
  expect(screen.getByRole('searchbox')).toHaveValue('phone')
})

it('shows a product that has no brand or reviews', async () => {
  mockApi((url) => {
    if (url.pathname.endsWith('/categories')) return json([])
    if (url.pathname.includes('/category/')) {
      return json({ products: [summary(1), summary(2, 'Sibling')], total: 2, skip: 0 })
    }
    return json({
      ...summary(1),
      description: 'A product.',
      stock: 3,
      sku: 'SKU-1',
      weight: 4,
      dimensions: { width: 1, height: 2, depth: 3 },
      warrantyInformation: '1 year warranty',
      shippingInformation: 'Ships in 1 week',
      availabilityStatus: 'In Stock',
      returnPolicy: 'No return policy',
      minimumOrderQuantity: 2,
      reviews: [],
      images: ['/a.webp', '/b.webp'],
      meta: { qrCode: '/qr.png' },
    })
  })
  renderApp('/list/1')

  expect(await screen.findByRole('heading', { name: 'Product 1' })).toBeInTheDocument()
  expect(screen.queryByText('Brand')).not.toBeInTheDocument()
  expect(screen.getByText('No reviews yet.')).toBeInTheDocument()
  // Related products never include the one being viewed.
  expect(await screen.findByRole('link', { name: 'Sibling' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Product 1' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Previous image' }))
  expect(screen.getByRole('img', { name: /image 2 of 2/ })).toHaveAttribute('src', '/b.webp')
})
