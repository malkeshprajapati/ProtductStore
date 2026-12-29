import { useRegion } from '@/features/region/useRegion'
import type { ProductSummary } from '../api'

interface PriceProps {
  product: Pick<ProductSummary, 'price' | 'discountPercentage' | 'prices'>
  large?: boolean
  /** Set to false where the discount is already shown, such as on a card. */
  badge?: boolean
}

export function Price({ product, large, badge = true }: PriceProps) {
  const { t, money, quote } = useRegion()
  const { list, sale } = quote(product)
  const percent = Math.round(product.discountPercentage)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={`font-bold ${large ? 'text-4xl' : 'text-lg'}`}>{money(sale)}</span>
      {percent > 0 && (
        <>
          <s className="text-sm text-muted">
            <span className="sr-only">{t('originalPrice')} </span>
            {money(list)}
          </s>
          {badge && (
            <span className="rounded-pill bg-positive-soft px-2.5 py-1 text-xs font-bold">
              {t('percentOff', { n: percent })}
            </span>
          )}
        </>
      )}
    </p>
  )
}
