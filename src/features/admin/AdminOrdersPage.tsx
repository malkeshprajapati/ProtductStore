import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { ORDER_STATUSES, type Order } from '@/features/orders/model'
import { countryName } from '@/features/region/model'
import { Badge, PageHeader } from './components/controls'
import { formatTime, needsReturnAction, orderMoney, STATUS_LABELS } from './orders'
import { useStore } from './store'

const PAGE_SIZE = 20
const control =
  'h-11 min-w-0 rounded-lg border border-line bg-white px-3.5 text-sm hover:border-muted max-sm:flex-1'

const matchesSearch = ({ number, customer, lines }: Order, q: string) =>
  [number, customer.name, customer.email, ...lines.map(({ title, sku }) => `${title} ${sku}`)]
    .join(' ')
    .toLowerCase()
    .includes(q.trim().toLowerCase())

export function AdminOrdersPage() {
  const { orders } = useStore()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''

  const found = orders.filter(
    (order) =>
      matchesSearch(order, q) &&
      (!status || (status === 'returns' ? needsReturnAction(order) : order.status === status)),
  )
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(params.get('page'))) || 1))

  const filter = (name: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(name, value)
        else current.delete(name)
        if (name !== 'page') current.delete('page')
        return current
      },
      { replace: name === 'q' },
    )

  return (
    <>
      <PageHeader title="Orders" />
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search orders"
          placeholder="Search by number, customer or product"
          value={q}
          onChange={(event) => filter('q', event.target.value)}
          className={`${control} min-w-56 flex-1 max-sm:basis-full`}
        />
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => filter('status', event.target.value)}
          className={control}
        >
          <option value="">Any status</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
          <option value="returns">Returns to handle</option>
        </select>
      </div>
      <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="stacked w-full sm:min-w-3xl text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              {['Order', 'Customer', 'Country', 'Items', 'Total', 'Status'].map((heading) => (
                <th key={heading} scope="col" className="p-3.5">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((order) => (
              <tr key={order.number} className="hover:bg-surface">
                <td className="p-3.5">
                  <Link
                    to={`/admin/orders/${order.number}`}
                    className="font-bold hover:text-brand hover:underline"
                  >
                    {order.number}
                  </Link>
                  <span className="block text-xs text-muted">{formatTime(order.placedAt)}</span>
                </td>
                <td data-label="Customer" className="p-3.5">{order.customer.name}</td>
                <td data-label="Country" className="p-3.5">{countryName(order.country)}</td>
                <td data-label="Items" className="p-3.5">
                  {order.lines.reduce((sum, { quantity }) => sum + quantity, 0)}
                </td>
                <td data-label="Total" className="p-3.5">{orderMoney(order, order.total)}</td>
                <td data-label="Status" className="p-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge positive={order.status === 'delivered'}>
                      {STATUS_LABELS[order.status]}
                    </Badge>
                    {order.sample && <Badge>Sample</Badge>}
                    {order.return && <Badge>Return {order.return.status}</Badge>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {found.length === 0 && (
          <p className="p-10 text-center text-muted">
            {orders.length === 0
              ? 'No orders yet. They appear here as shoppers place them.'
              : 'No orders match these filters.'}
          </p>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4 text-sm">
        <p aria-live="polite" className="text-muted">
          {found.length} {found.length === 1 ? 'order' : 'orders'}, page {page} of {pages}
        </p>
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="max-sm:px-4"
            disabled={page === 1}
            onClick={() => filter('page', String(page - 1))}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            className="max-sm:px-4"
            disabled={page === pages}
            onClick={() => filter('page', String(page + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </>
  )
}
