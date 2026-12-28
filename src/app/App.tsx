import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { subscribeToStore } from '@/features/store/db'
import { getSession, subscribeToSession } from '@/lib/session'
import { startPersonalSync } from './personal'
import { createQueryClient } from './query-client'
import { routes } from './routes'

const router = createBrowserRouter(routes)

export function App() {
  const [queryClient] = useState(createQueryClient)
  const user = useRef(getSession()?.user.id)

  // Never let one user's cached data outlive their session.
  useEffect(
    () =>
      subscribeToSession(() => {
        const id = getSession()?.user.id
        if (id !== user.current) queryClient.clear()
        user.current = id
      }),
    [queryClient],
  )

  // The owner has no cart.
  useEffect(
    () => (window.location.pathname.startsWith('/admin') ? undefined : startPersonalSync()),
    [],
  )

  // Show changes made in another tab or on another device.
  useEffect(
    () =>
      subscribeToStore(() => {
        void queryClient.invalidateQueries({ queryKey: ['store'] })
        void queryClient.invalidateQueries({ queryKey: ['products'] })
      }),
    [queryClient],
  )

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
