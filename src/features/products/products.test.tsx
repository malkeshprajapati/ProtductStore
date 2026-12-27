import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'
import { readFilters, writeFilters } from './filters'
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

beforeEach(() => setSession(session))

describe('filters', () => {
  it('round-trips through the URL', () => {
    const filters = { q: '', category: 'beauty', sort: 'price-asc' } as const
    expect(readFilters(writeFilters(filters))).toEqual(filters)
  })

  it('ignores an unknown sort and drops the category while searching', () => {
    expect(readFilters(new URLSearchParams('q=a&category=beauty&sort=toString'))).toEqual({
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

it('shows a product that has no brand or reviews', async () => {
  mockApi(() =>
    json({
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
    }),
  )
  renderApp('/list/1')

  expect(await screen.findByRole('heading', { name: 'Product 1' })).toBeInTheDocument()
  expect(screen.queryByText('Brand')).not.toBeInTheDocument()
  expect(screen.getByText('No reviews yet.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Previous image' }))
  expect(screen.getByRole('img', { name: /image 2 of 2/ })).toHaveAttribute('src', '/b.webp')
})
