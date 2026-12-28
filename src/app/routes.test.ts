import { matchRoutes } from 'react-router'
import { expect, it } from 'vitest'
import { routesFor } from './routes'

const opens = (site: 'store' | 'admin' | undefined, path: string) =>
  matchRoutes(routesFor(site), path)?.at(-1)?.route.path

it('opens only the part a website is for', () => {
  expect(opens('store', '/cart')).toBe('/cart')
  expect(opens('store', '/admin/login')).toBeUndefined()
  expect(opens('store', '/admin/orders')).toBeUndefined()

  expect(opens('admin', '/admin/orders')).toBe('orders')
  expect(opens('admin', '/reset-password')).toBe('/reset-password')
  // Sent on to the panel.
  for (const path of ['/', '/login', '/cart']) expect(opens('admin', path)).toBe('*')
})

it('opens both when it is not told', () => {
  expect(opens(undefined, '/cart')).toBe('/cart')
  expect(opens(undefined, '/admin/login')).toBe('/admin/login')
})
