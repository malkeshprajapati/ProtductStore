import { formatPrice } from '@/lib/format'
import { salePrice } from '../pricing'

interface PriceProps {
  price: number
  discountPercentage: number
  large?: boolean
  /** Set to false where the discount is already shown, such as on a card. */
  badge?: boolean
}

export function Price({ price, discountPercentage, large, badge = true }: PriceProps) {
  const percent = Math.round(discountPercentage)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={`font-bold ${large ? 'text-4xl' : 'text-lg'}`}>
        {formatPrice(salePrice(price, discountPercentage))}
      </span>
      {percent > 0 && (
        <>
          <s className="text-sm text-muted">
            <span className="sr-only">Original price </span>
            {formatPrice(price)}
          </s>
          {badge && (
            <span className="rounded-full bg-positive-soft px-2.5 py-1 text-xs font-bold">
              {percent}% off
            </span>
          )}
        </>
      )}
    </p>
  )
}
