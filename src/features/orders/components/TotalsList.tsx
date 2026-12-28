import { useRegion } from '@/features/region/useRegion'
import { formatMoney } from '@/features/region/model'
import type { Order, Totals } from '../model'

type Terms = Pick<
  Order,
  'country' | 'currency' | 'wholePrices' | 'taxName' | 'taxIncluded' | 'coupon'
>

export function TotalsList({ totals, terms }: { totals: Totals; terms: Terms }) {
  const { t, language } = useRegion()
  const money = (amount: number) => formatMoney(amount, { ...terms, code: terms.country }, language)

  const rows: [string, string][] = [[t('subtotal'), money(totals.subtotal)]]
  if (totals.discount > 0) {
    rows.push([t('discountLine', { code: terms.coupon }), money(-totals.discount)])
  }
  rows.push([t('delivery'), totals.shipping === 0 ? t('free') : money(totals.shipping)])
  if (!terms.taxIncluded && totals.tax > 0) rows.push([terms.taxName, money(totals.tax)])

  return (
    <dl className="space-y-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-line pt-3 text-lg font-bold">
        <dt>{t('total')}</dt>
        <dd>{money(totals.total)}</dd>
      </div>
      {terms.taxIncluded && totals.tax > 0 && (
        <div className="text-muted">
          {t('includesTax', { amount: money(totals.tax), tax: terms.taxName })}
        </div>
      )}
    </dl>
  )
}
