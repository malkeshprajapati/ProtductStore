import type { ReactNode } from 'react'
import { useRegion } from '@/features/region/useRegion'
import type { usePricedCart } from '../api'
import { TotalsList } from './TotalsList'

export function CartSummary({
  cart: { totals, coupon },
  children,
}: {
  cart: ReturnType<typeof usePricedCart>
  children: ReactNode
}) {
  const { t, country } = useRegion()
  return (
    <section
      aria-label={t('summary')}
      className="space-y-6 rounded-2xl bg-surface p-6 lg:sticky lg:top-36"
    >
      <h2 className="text-lg font-bold">{t('summary')}</h2>
      <TotalsList
        totals={totals}
        terms={{
          country: country.code,
          currency: country.currency,
          wholePrices: country.wholePrices,
          taxName: country.tax.name,
          taxIncluded: country.tax.included,
          coupon: coupon.code,
        }}
      />
      {children}
    </section>
  )
}
