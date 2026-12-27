import { formatPrice } from '@/lib/format'
import { salePrice } from '../pricing'

interface PriceProps {
  price: number
  discountPercentage: number
  large?: boolean
}

export function Price({ price, discountPercentage, large }: PriceProps) {
  const percent = Math.round(discountPercentage)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={`font-bold ${large ? 'text-3xl' : 'text-lg'}`}>
        {formatPrice(salePrice(price, discountPercentage))}
      </span>
      {percent > 0 && (
        <>
          <s className="text-sm text-muted">
            <span className="sr-only">Original price </span>
            {formatPrice(price)}
          </s>
          <span className="rounded bg-positive-soft px-1.5 py-0.5 text-xs font-bold">
            {percent}% off
          </span>
        </>
      )}
    </p>
  )
}
