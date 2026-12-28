import { Link, useSearchParams } from 'react-router'
import { RANGES, salesReport } from '@/features/orders/sales'
import { countryName } from '@/features/region/model'
import { formatPrice } from '@/lib/format'
import { PageHeader, Panel } from './components/controls'
import { RankedBars } from './components/RankedBars'
import { SalesChart } from './components/SalesChart'
import { useStore } from './store'

function change(now: number, before: number) {
  if (before === 0) return now === 0 ? 'No change' : 'Nothing in the period before'
  const percent = Math.round(((now - before) / before) * 100)
  if (percent === 0) return 'Same as the period before'
  return `${percent > 0 ? '▲' : '▼'} ${Math.abs(percent)}% on the period before`
}

export function SalesPage() {
  const { orders } = useStore()
  const [params, setParams] = useSearchParams()
  const range = RANGES.find((it) => String(it) === params.get('days')) ?? 30
  const countries = [...new Set(orders.map((order) => order.country))]
    .map((code) => ({ code, name: countryName(code) }))
    .toSorted((a, b) => a.name.localeCompare(b.name))
  const country = countries.find(({ code }) => code === params.get('country'))?.code ?? ''

  const report = salesReport(
    country ? orders.filter((order) => order.country === country) : orders,
    range,
  )
  const { totals, previous } = report
  const set = (name: string, value: string) =>
    setParams((current) => {
      if (value) current.set(name, value)
      else current.delete(name)
      return current
    })

  const tiles = [
    { label: 'Revenue', value: formatPrice(totals.revenue), note: change(totals.revenue, previous.revenue) },
    { label: 'Orders', value: String(totals.orders), note: change(totals.orders, previous.orders) },
    { label: 'Average order', value: formatPrice(totals.average), note: change(totals.average, previous.average) },
    { label: 'Refunded', value: formatPrice(totals.refunded), note: change(totals.refunded, previous.refunded) },
  ]

  return (
    <>
      <PageHeader title="Sales" />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Period" className="flex flex-wrap gap-2 max-sm:w-full">
          {RANGES.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={days === range}
              onClick={() => set('days', String(days))}
              className={`h-10 rounded-full border px-4 text-sm font-bold whitespace-nowrap transition-colors max-sm:flex-1 max-sm:px-2 ${
                days === range
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white hover:border-brand hover:text-brand'
              }`}
            >
              Last {days} days
            </button>
          ))}
        </div>
        <select
          aria-label="Country"
          value={country}
          onChange={(event) => set('country', event.target.value)}
          className="h-10 rounded-full border border-line bg-white px-4 text-sm font-bold hover:border-muted max-sm:w-full"
        >
          <option value="">All countries</option>
          {countries.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {report.samples > 0 && (
        <p className="mb-6 rounded-2xl bg-brand-soft p-4 text-sm font-bold">
          Includes {report.samples} sample {report.samples === 1 ? 'order' : 'orders'}, which are
          invented. Remove them under Data.
        </p>
      )}

      {totals.orders === 0 && previous.orders === 0 ? (
        <Panel title="No sales yet">
          <p className="text-sm text-muted">
            Orders from the last {range} days will appear here. To see how this page looks with
            sales, add sample orders under{' '}
            <Link to="/admin/data" className="text-brand underline">
              Data
            </Link>
            .
          </p>
        </Panel>
      ) : (
        <div className="space-y-6">
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {tiles.map(({ label, value, note }) => (
              <li key={label} className="rounded-2xl border border-line bg-white p-5">
                <p className="text-sm text-muted">{label}</p>
                <p className="mt-2 text-xl font-bold break-words sm:text-2xl">{value}</p>
                <p className="mt-1 text-xs text-muted">{note}</p>
              </li>
            ))}
          </ul>
          <Panel title={range === 90 ? 'Revenue by week' : 'Revenue by day'}>
            <SalesChart buckets={report.buckets} />
          </Panel>
          <div className={`grid grid-cols-1 items-start gap-6 ${country ? '' : 'lg:grid-cols-2'}`}>
            {!country && (
              <Panel title="Revenue by country">
                <RankedBars
                  items={report.countries.map((it) => ({ ...it, label: countryName(it.key) }))}
                  nouns={['order', 'orders']}
                />
              </Panel>
            )}
            <Panel title="Top products">
              <RankedBars items={report.products.slice(0, 6)} nouns={['sold', 'sold']} />
            </Panel>
          </div>
          <p className="text-sm text-muted">
            In US dollars, at the exchange rate of each order’s day. Refunds are taken off, and
            cancelled orders are left out. Revenue includes tax and delivery; product figures leave
            out delivery.
          </p>
        </div>
      )}
    </>
  )
}
