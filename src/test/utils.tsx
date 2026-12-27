import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from '@/app/query-client'
import { routes } from '@/app/routes'
import type { Session } from '@/lib/session'

export const session: Session = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  user: { firstName: 'Emily', lastName: 'Johnson', image: '/emily.png' },
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response>

/** Replaces the network. The handler sees every request the app makes. */
export const mockApi = (handler: Handler) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => handler(new URL(String(input)), init ?? {}))

export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}
