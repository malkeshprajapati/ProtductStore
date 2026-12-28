import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { getCart, setCoupon, setQuantity } from '@/features/orders/cart'
import { updateStore } from '@/features/store/db'
import { createStore } from '@/features/store/model'
import { json, mockApi, renderApp } from '@/test/utils'
import type { Product } from './api'

const product = (id: number, change: Partial<Product>): Product => ({
  id,
  title: `Product ${id}`,
  description: '',
  category: 'beauty',
  price: 10,
  discountPercentage: 0,
  rating: 4,
  stock: 5,
  sku: `SKU-${id}`,
  weight: 1,
  dimensions: { width: 1, height: 1, depth: 1 },
  warrantyInformation: '',
  shippingInformation: '',
  availabilityStatus: 'In Stock',
  returnPolicy: '',
  minimumOrderQuantity: 1,
  reviews: [],
  images: [],
  thumbnail: '',
  meta: { qrCode: '' },
  ...change,
})

beforeEach(async () => {
  mockApi(() => json({ message: 'not found' }, 404))
  const store = createStore(
    [
      product(1, { title: 'Red', brand: 'Acme', price: 10, rating: 4.8 }),
      product(2, { title: 'Green', brand: 'Bolt', price: 20, rating: 3.2 }),
      product(3, { title: 'Blue', brand: 'Acme', price: 30, stock: 0 }),
      // On sale for $16.
      product(4, { title: 'Black', price: 40, discountPercentage: 60, category: 'laptops' }),
    ],
    ['beauty', 'laptops'],
  )
  await updateStore((it) => it, store)
  return () => {
    setQuantity(1, 0)
    setCoupon('')
  }
})

/** The titles in the list, below the showcase. */
const shown = () =>
  within(document.getElementById('products')!.parentElement!)
    .getAllByRole('article')
    .map((card) => within(card).getByRole('heading').textContent)
const finds = (...titles: string[]) =>
  waitFor(() => expect(shown().slice(-titles.length)).toEqual(titles))
const count = (text: string) =>
  waitFor(() => expect(screen.getByText(text, { selector: 'p' })).toBeInTheDocument())

it('narrows the list by brand, price, rating and stock, for a guest', async () => {
  const router = renderApp('/?category=beauty')
  const user = userEvent.setup()
  await count('3 products')
  await user.click(await screen.findByRole('button', { name: 'Filters' }))
  const panel = within(screen.getByRole('region', { name: 'Filters' }))
  // Only the brands in this category, with how many each has.
  expect(panel.getAllByRole('checkbox').map((it) => it.closest('label')?.textContent)).toEqual([
    'Acme2',
    'Bolt1',
    'In stock only',
  ])

  await user.click(panel.getByRole('checkbox', { name: /Acme/ }))
  await finds('Red', 'Blue')
  await user.click(panel.getByRole('checkbox', { name: 'In stock only' }))
  await count('1 product')
  expect(router.state.location.search).toBe('?category=beauty&brand=Acme&stock=in')

  await user.click(screen.getByRole('button', { name: 'Remove filter: Acme' }))
  await finds('Red', 'Green')
  await user.type(panel.getByLabelText('From'), '15{Enter}')
  await finds('Green')
  await count('1 product')
  await user.selectOptions(panel.getByLabelText('Rating'), '4 stars and up')
  expect(await screen.findByText(/Nothing matches these filters/)).toBeInTheDocument()

  await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!)
  await count('3 products')
  expect(router.state.location.search).toBe('?category=beauty')
  expect(panel.getByLabelText('From')).toHaveValue(null)
})

it('filters by the price shoppers pay, and ignores prices in other money', async () => {
  const router = renderApp('/?min=15&max=18&currency=USD')
  await count('1 product')
  expect(screen.getByRole('button', { name: 'Remove filter: $15.00 to $18.00' })).toBeInTheDocument()
  router.navigate('/?min=15&max=18&currency=INR')
  await count('4 products')
  expect(screen.queryByRole('button', { name: /^Remove filter/ })).not.toBeInTheDocument()
})

it('keeps a guest’s cart, and asks for a login at the checkout', async () => {
  setQuantity(1, 2)
  setCoupon('SAVE')
  renderApp('/cart')
  const user = userEvent.setup()
  expect(await screen.findByText('Log in to use this code.')).toBeInTheDocument()
  expect(screen.getByText('You will log in or create an account next.')).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Checkout' }))
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  expect(getCart().lines).toEqual([{ id: 1, quantity: 2 }])
})
