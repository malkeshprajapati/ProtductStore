import type { RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { PageLoader } from '@/components/ui/PageLoader'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { RequireOwner } from '@/features/auth/RequireOwner'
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
        path: '/register',
        lazy: async () => ({
          Component: (await import('@/features/auth/RegisterPage')).RegisterPage,
        }),
      },
      {
        path: '/reset-password',
        lazy: async () => ({
          Component: (await import('@/features/auth/ResetPasswordPage')).ResetPasswordPage,
        }),
      },
      {
        path: '/admin/login',
        lazy: async () => ({
          Component: (await import('@/features/admin/AdminLoginPage')).AdminLoginPage,
        }),
      },
      {
        Component: RequireOwner,
        children: [
          {
            path: '/admin',
            lazy: async () => ({
              Component: (await import('@/features/admin/AdminShell')).AdminShell,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/admin/OverviewPage')).OverviewPage,
                }),
              },
              {
                path: 'products',
                lazy: async () => ({
                  Component: (await import('@/features/admin/ProductsPage')).ProductsPage,
                }),
              },
              {
                path: 'products/new',
                lazy: async () => ({
                  Component: (await import('@/features/admin/ProductEditorPage')).ProductEditorPage,
                }),
              },
              {
                path: 'products/:id',
                lazy: async () => ({
                  Component: (await import('@/features/admin/ProductEditorPage')).ProductEditorPage,
                }),
              },
              {
                path: 'inventory',
                lazy: async () => ({
                  Component: (await import('@/features/admin/InventoryPage')).InventoryPage,
                }),
              },
              {
                path: 'categories',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CategoriesPage')).CategoriesPage,
                }),
              },
              {
                path: 'sales',
                lazy: async () => ({
                  Component: (await import('@/features/admin/SalesPage')).SalesPage,
                }),
              },
              {
                path: 'customers',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CustomersPage')).CustomersPage,
                }),
              },
              {
                path: 'customers/:id',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CustomerPage')).CustomerPage,
                }),
              },
              {
                path: 'reviews',
                lazy: async () => ({
                  Component: (await import('@/features/admin/ReviewsPage')).ReviewsPage,
                }),
              },
              {
                path: 'activity',
                lazy: async () => ({
                  Component: (await import('@/features/admin/ActivityPage')).ActivityPage,
                }),
              },
              {
                path: 'orders',
                lazy: async () => ({
                  Component: (await import('@/features/admin/AdminOrdersPage')).AdminOrdersPage,
                }),
              },
              {
                path: 'orders/:number',
                lazy: async () => ({
                  Component: (await import('@/features/admin/AdminOrderPage')).AdminOrderPage,
                }),
              },
              {
                path: 'coupons',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CouponsPage')).CouponsPage,
                }),
              },
              {
                path: 'coupons/new',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CouponEditorPage')).CouponEditorPage,
                }),
              },
              {
                path: 'coupons/:code',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CouponEditorPage')).CouponEditorPage,
                }),
              },
              {
                path: 'home',
                lazy: async () => ({
                  Component: (await import('@/features/admin/HomeContentPage')).HomeContentPage,
                }),
              },
              {
                path: 'countries',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CountriesPage')).CountriesPage,
                }),
              },
              {
                path: 'countries/new',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CountryEditorPage')).CountryEditorPage,
                }),
              },
              {
                path: 'countries/:code',
                lazy: async () => ({
                  Component: (await import('@/features/admin/CountryEditorPage')).CountryEditorPage,
                }),
              },
              {
                path: 'translations',
                lazy: async () => ({
                  Component: (await import('@/features/admin/TranslationsPage')).TranslationsPage,
                }),
              },
              {
                path: 'data',
                lazy: async () => ({
                  Component: (await import('@/features/admin/DataPage')).DataPage,
                }),
              },
            ],
          },
        ],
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
                path: '/cart',
                lazy: async () => ({
                  Component: (await import('@/features/orders/CartPage')).CartPage,
                }),
              },
              {
                path: '/checkout',
                lazy: async () => ({
                  Component: (await import('@/features/orders/CheckoutPage')).CheckoutPage,
                }),
              },
              {
                path: '/wishlist',
                lazy: async () => ({
                  Component: (await import('@/features/wishlist/WishlistPage')).WishlistPage,
                }),
              },
              {
                path: '/orders',
                lazy: async () => ({
                  Component: (await import('@/features/orders/OrdersPage')).OrdersPage,
                }),
              },
              {
                path: '/orders/:number',
                lazy: async () => ({
                  Component: (await import('@/features/orders/OrderPage')).OrderPage,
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
