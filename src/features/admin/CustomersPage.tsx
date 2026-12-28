import { Link, useSearchParams } from 'react-router'
import { listCustomers } from '@/features/orders/customers'
import { formatPrice } from '@/lib/format'
import { Badge, PageHeader } from './components/controls'
import { formatTime } from './orders'
import { useStore } from './store'

export function CustomersPage() {
  const store = useStore()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const customers = listCustomers(store)
  const found = customers.filter(({ name, email, phone }) =>
    `${name} ${email} ${phone}`.toLowerCase().includes(q.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeader title="Customers" />
      <input
        type="search"
        aria-label="Search customers"
        placeholder="Search by name, email or phone"
        value={q}
        onChange={(event) =>
          setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })
        }
        className="mb-4 h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm hover:border-muted"
      />
      <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="stacked w-full sm:min-w-3xl text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              {['Customer', 'Orders', 'Spent (US$)', 'Last order', 'Status'].map((heading) => (
                <th key={heading} scope="col" className="p-3.5">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {found.map(({ id, name, email, orders, spent, blocked }) => (
              <tr key={id} className="hover:bg-surface">
                <td className="p-3.5">
                  <Link
                    to={`/admin/customers/${id}`}
                    className="font-bold hover:text-brand hover:underline"
                  >
                    {name}
                  </Link>
                  <span className="block text-xs text-muted">{email}</span>
                </td>
                <td data-label="Orders" className="p-3.5">{orders.length}</td>
                <td data-label="Spent" className="p-3.5">{formatPrice(spent)}</td>
                <td data-label="Last order" className="p-3.5">{formatTime(orders[0]!.placedAt)}</td>
                <td data-label="Status" className="p-3.5">
                  <div className="flex gap-1.5">
                    <Badge positive={!blocked}>{blocked ? 'Blocked' : 'Active'}</Badge>
                    {orders.some(({ sample }) => sample) && <Badge>Sample</Badge>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {found.length === 0 && (
          <p className="p-10 text-center text-muted">
            {customers.length === 0
              ? 'No customers yet. Shoppers appear here after their first order.'
              : 'No customers match this search.'}
          </p>
        )}
      </div>
    </>
  )
}
