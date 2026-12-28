import { Link } from 'react-router'
import { visibleProducts } from '@/features/store/catalog'
import { reviewStatus } from '@/features/products/reviews'
import { LOW_STOCK } from '@/features/store/model'
import { needsReturnAction } from './orders'
import { PageHeader, Panel } from './components/controls'
import { useStore } from './store'

export function OverviewPage() {
  const store = useStore()
  const { products, orders } = store
  const running = products
    .filter(({ stock }) => stock <= LOW_STOCK)
    .toSorted((a, b) => a.stock - b.stock)
  const out = running.filter(({ stock }) => stock <= 0).length

  const figures = [
    {
      label: 'Orders to pack',
      value: orders.filter(({ status }) => status === 'placed').length,
      to: '/admin/orders?status=placed',
    },
    {
      label: 'Orders to ship',
      value: orders.filter(({ status }) => status === 'packed').length,
      to: '/admin/orders?status=packed',
    },
    {
      label: 'Returns to handle',
      value: orders.filter(needsReturnAction).length,
      to: '/admin/orders?status=returns',
    },
    {
      label: 'Reviews waiting',
      value: products
        .flatMap(({ reviews }) => reviews)
        .filter((review) => reviewStatus(review) === 'pending').length,
      to: '/admin/reviews',
    },
    { label: 'Products in the store', value: visibleProducts(store).length, to: '/admin/products' },
    {
      label: 'Drafts',
      value: products.filter(({ status }) => status === 'draft').length,
      to: '/admin/products?status=draft',
    },
    { label: 'Out of stock', value: out, to: '/admin/inventory?level=out' },
    { label: 'Low stock', value: running.length - out, to: '/admin/inventory?level=low' },
  ]

  return (
    <>
      <PageHeader title="Overview" />
      <ul className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {figures.map(({ label, value, to }) => (
          <li key={label}>
            <Link
              to={to}
              className="block h-full rounded-2xl border border-line bg-white p-5 transition-colors hover:border-brand"
            >
              <span className="block text-sm text-muted">{label}</span>
              <span className="mt-2 block text-3xl font-bold">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Panel title="Restock first">
        {running.length === 0 ? (
          <p className="text-sm text-muted">Every product has more than {LOW_STOCK} in stock.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {running.slice(0, 8).map(({ id, title, stock }) => (
              <li key={id} className="flex justify-between gap-4 py-3">
                <Link to={`/admin/products/${id}`} className="font-bold hover:text-brand hover:underline">
                  {title}
                </Link>
                <span className="shrink-0 text-muted">{stock} left</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <p className="mt-6 text-sm text-muted">
        Shoppers see your changes when they next open the store, or within a few minutes if it is
        already open.
      </p>
    </>
  )
}
