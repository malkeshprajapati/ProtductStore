import type { Ranked } from '@/features/orders/sales'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

interface Props {
  items: Ranked[]
  /** Singular and plural of what `count` counts. */
  nouns: [string, string]
}

/** Horizontal bars, largest first, each with its value beside it. */
export function RankedBars({ items, nouns }: Props) {
  const top = Math.max(...items.map(({ revenue }) => revenue), 1)
  return (
    <ul className="space-y-4 text-sm">
      {items.map(({ key, label, revenue, count }) => (
        <li key={key} className="group">
          <div className="mb-1.5 flex justify-between gap-4">
            <span className="min-w-0 truncate">
              {label}{' '}
              <span className="text-muted">
                {count} {nouns[count === 1 ? 0 : 1]}
              </span>
            </span>
            <span className="font-bold">{money.format(revenue)}</span>
          </div>
          <div
            className="h-2.5 rounded-r-sm bg-brand transition-colors group-hover:bg-brand-dark"
            style={{ width: `${Math.max(0.5, (revenue / top) * 100)}%` }}
          />
        </li>
      ))}
    </ul>
  )
}
