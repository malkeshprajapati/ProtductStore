import type { RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { PageLoader } from '@/components/ui/PageLoader'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { RouteError } from './RouteError'

export const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteError,
    HydrateFallback: PageLoader,
    children: [
      {
        path: '/login',
        lazy: async () => ({
          Component: (await import('@/features/auth/LoginPage')).LoginPage,
        }),
      },
      {
        Component: RequireAuth,
        children: [
          {
            Component: AppShell,
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/products/CatalogPage')).CatalogPage,
                }),
              },
              {
                path: '/list/:id',
                lazy: async () => ({
                  Component: (await import('@/features/products/ProductPage')).ProductPage,
                }),
              },
              {
                path: '/profile',
                lazy: async () => ({
                  Component: (await import('@/features/profile/ProfilePage')).ProfilePage,
                }),
              },
            ],
          },
        ],
      },
    ],
  },
]
