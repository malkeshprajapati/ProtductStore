import { redirect, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { LoadingRoute } from '@/components/layout/LoadingScreen'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { RequireOwner } from '@/features/auth/RequireOwner'
import type { Area } from '@/lib/account'
import { SITE } from '@/lib/env'
import { RouteError } from './RouteError'

const storeRoutes: RouteObject[] = [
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
        path: '/wishlist',
        lazy: async () => ({
          Component: (await import('@/features/wishlist/WishlistPage')).WishlistPage,
        }),
      },
      {
        path: '/pages/:slug',
        lazy: async () => ({
          Component: (await import('@/features/site/InfoPage')).InfoPage,
        }),
      },
      // Everything else belongs to an account.
      {
        Component: RequireAuth,
        children: [
          {
            path: '/checkout',
            lazy: async () => ({
              Component: (await import('@/features/orders/CheckoutPage')).CheckoutPage,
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
]

const adminRoutes: RouteObject[] = [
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
            path: 'profile',
            lazy: async () => ({
              Component: (await import('@/features/admin/AdminProfilePage')).AdminProfilePage,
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
            path: 'home/new',
            lazy: async () => ({
              Component: (await import('@/features/admin/HomeSectionPage')).HomeSectionPage,
            }),
          },
          {
            path: 'home/:id',
            lazy: async () => ({
              Component: (await import('@/features/admin/HomeSectionPage')).HomeSectionPage,
            }),
          },
          {
            path: 'branding',
            lazy: async () => ({
              Component: (await import('@/features/admin/BrandingPage')).BrandingPage,
            }),
          },
          {
            path: 'pages',
            lazy: async () => ({
              Component: (await import('@/features/admin/PagesPage')).PagesPage,
            }),
          },
          {
            path: 'pages/new',
            lazy: async () => ({
              Component: (await import('@/features/admin/PageEditorPage')).PageEditorPage,
            }),
          },
          {
            path: 'pages/:slug',
            lazy: async () => ({
              Component: (await import('@/features/admin/PageEditorPage')).PageEditorPage,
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
]

/** The pages of a website: one of the two parts, or both. */
export const routesFor = (site: Area | undefined): RouteObject[] => [
  {
    ErrorBoundary: RouteError,
    HydrateFallback: LoadingRoute,
    children: [
      {
        path: '/reset-password',
        lazy: async () => ({
          Component: (await import('@/features/auth/ResetPasswordPage')).ResetPasswordPage,
        }),
      },
      ...(site === 'admin' ? [] : storeRoutes),
      ...(site === 'store' ? [] : adminRoutes),
      // An admin website has nothing else to show.
      ...(site === 'admin' ? [{ path: '*', loader: () => redirect('/admin') }] : []),
    ],
  },
]

export const routes = routesFor(SITE)
