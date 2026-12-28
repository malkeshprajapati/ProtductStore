import { QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { Suspense, use, useEffect, useRef, useState } from 'react'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { subscribeToStore } from '@/features/store/db'
import { AREA } from '@/lib/env'
import { getSession, subscribeToSession } from '@/lib/session'
import { startPersonalSync } from './personal'
import { createQueryClient } from './query-client'
import { routes } from './routes'

const router = createBrowserRouter(routes)

function Main() {
  const queryClient = useQueryClient()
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

  // The admin panel has no cart.
  useEffect(() => (AREA === 'admin' ? undefined : startPersonalSync()), [])

  // Show changes made in another tab or on another device.
  useEffect(
    () =>
      subscribeToStore(() => {
        void queryClient.invalidateQueries({ queryKey: ['store'] })
        void queryClient.invalidateQueries({ queryKey: ['products'] })
      }),
    [queryClient],
  )

  return <RouterProvider router={router} />
}

function Ready({ session }: { session: Promise<void> }) {
  use(session)
  return <Main />
}

/** Shows an outline of the page until `session`, which finds out who is signed in, is done. */
export function App({ session }: { session: Promise<void> }) {
  const [queryClient] = useState(createQueryClient)
  const { pathname, search } = window.location
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<LoadingScreen pathname={pathname} search={search} />}>
        <Ready session={session} />
      </Suspense>
    </QueryClientProvider>
  )
}
