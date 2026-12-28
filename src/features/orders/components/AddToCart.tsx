import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import type { Product } from '@/features/products/api'
import { useRegion } from '@/features/region/useRegion'
import { minimumOf } from '../api'
import { setQuantity, useCart } from '../cart'
import { QuantityInput } from './QuantityInput'

export function AddToCart({ product }: { product: Product }) {
  const { t } = useRegion()
  const inCart = useCart().lines.find(({ id }) => id === product.id)?.quantity ?? 0
  const minimum = minimumOf(product)
  const [chosen, setChosen] = useState(minimum)
  const [added, setAdded] = useState(false)

  if (product.stock < minimum) return null

  // The minimum applies to the order, so more can be added one at a time.
  const min = inCart >= minimum ? 1 : minimum
  const left = product.stock - inCart
  const quantity = Math.max(min, Math.min(chosen, left))

  return (
    <div className="mt-6">
      {left >= min ? (
        <div className="flex flex-wrap gap-3">
          <QuantityInput
            label={t('quantity')}
            value={quantity}
            min={min}
            max={left}
            onChange={setChosen}
          />
          <Button
            className="min-w-44"
            onClick={() => {
              setQuantity(product.id, inCart + quantity)
              setChosen(1)
              setAdded(true)
            }}
          >
            <ShoppingCart className="size-4.5" aria-hidden />
            {t('addToCart')}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted">{t('cartFull')}</p>
      )}
      <p role="status" className="mt-3 text-sm">
        {added && inCart > 0 && t('addedToCart', { n: inCart })}
      </p>
      {inCart > 0 && (
        <Link to="/cart" className="text-sm font-bold text-brand hover:underline">
          {t('viewCart')}
        </Link>
      )}
    </div>
  )
}
