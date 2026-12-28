import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { axisTicks, type Bucket } from '@/features/orders/sales'

const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const plain = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  trailingZeroDisplay: 'stripIfInteger',
})
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const label = ({ from, to }: Bucket) =>
  from === to
    ? day.format(new Date(from))
    : `${day.format(new Date(from))} to ${day.format(new Date(to))}`
const orderCount = (count: number) => `${count} ${count === 1 ? 'order' : 'orders'}`

/** Revenue over time: one column per day or week, with a tooltip and a table of the same values. */
export function SalesChart({ buckets }: { buckets: Bucket[] }) {
  const [active, setActive] = useState<number>()
  const ticks = axisTicks(Math.max(...buckets.map(({ revenue }) => revenue)))
  const top = ticks.at(-1)!
  const axis = top >= 10_000 ? compact : plain
  const shown = active === undefined ? undefined : buckets[active]
  // Name about four columns, always including the latest.
  const every = Math.ceil(buckets.length / 4)

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - left) / width) * buckets.length)
    setActive(Math.max(0, Math.min(buckets.length - 1, index)))
  }
  const step = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (event.key === 'Escape') setActive(undefined)
    if (by === 0) return
    event.preventDefault()
    setActive((current) =>
      Math.max(0, Math.min(buckets.length - 1, (current ?? buckets.length) + by)),
    )
  }

  return (
    <div>
      <div className="flex gap-3 text-xs text-muted">
        <div className="relative h-56 w-12 shrink-0 text-right tabular-nums" aria-hidden>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {axis.format(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            role="img"
            aria-label="Revenue over time. Use the arrow keys to read each column, or open the table below."
            tabIndex={0}
            onPointerMove={follow}
            onPointerDown={follow}
            onPointerLeave={() => setActive(undefined)}
            onKeyDown={step}
            onBlur={() => setActive(undefined)}
            className="relative h-56"
          >
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-line"
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex">
              {buckets.map(({ from, revenue }, index) => (
                <div
                  key={from}
                  className={`flex min-w-0 flex-1 items-end justify-center px-px ${
                    index === active ? 'bg-brand-soft/70' : ''
                  }`}
                >
                  <div
                    className={`w-full max-w-6 rounded-t-sm ${
                      index === active ? 'bg-brand-dark' : 'bg-brand'
                    }`}
                    style={{
                      height: `${(revenue / top) * 100}%`,
                      minHeight: revenue > 0 ? 2 : 0,
                    }}
                  />
                </div>
              ))}
            </div>
            {shown && (
              <div
                className="pointer-events-none absolute top-0 z-1 w-40 rounded-lg bg-ink p-3 text-white shadow-card"
                style={{
                  // Slides from its left edge to its right edge, so it never leaves the chart.
                  left: `${((active! + 0.5) / buckets.length) * 100}%`,
                  translate: `${-((active! + 0.5) / buckets.length) * 100}% 0`,
                }}
              >
                <p className="text-base font-bold">{exact.format(shown.revenue)}</p>
                <p>{orderCount(shown.orders)}</p>
                <p className="text-white/70">{label(shown)}</p>
              </div>
            )}
          </div>
          <div className="mt-2 flex" aria-hidden>
            {buckets.map((bucket, index) => (
              <div key={bucket.from} className="relative h-4 min-w-0 flex-1">
                {(buckets.length - 1 - index) % every === 0 && (
                  <span
                    className={`absolute whitespace-nowrap ${
                      index === buckets.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                    }`}
                  >
                    {day.format(new Date(bucket.from))}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {shown && `${label(shown)}: ${exact.format(shown.revenue)}, ${orderCount(shown.orders)}`}
      </p>
      <details className="mt-5 text-sm">
        <summary className="w-fit cursor-pointer font-bold text-brand">Show as a table</summary>
        <div className="mt-3 max-h-72 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-brand text-white">
              <tr>
                {['Period', 'Revenue', 'Orders'].map((heading) => (
                  <th key={heading} scope="col" className="p-2.5">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {buckets.map((bucket) => (
                <tr key={bucket.from}>
                  <td className="p-2.5">{label(bucket)}</td>
                  <td className="p-2.5">{exact.format(bucket.revenue)}</td>
                  <td className="p-2.5">{bucket.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
