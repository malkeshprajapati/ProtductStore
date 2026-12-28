import { useId, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useFieldError } from '@/components/ui/useFieldError'
import { FormError } from '@/features/auth/FormError'
import { useRegion } from '@/features/region/useRegion'
import type { ShownOrder } from '../api'

interface Props {
  order: ShownOrder
  pending: boolean
  onSubmit: (lines: { productId: number; quantity: number }[], reason: string) => void
}

export function ReturnForm({ order, pending, onSubmit }: Props) {
  const { t, number } = useRegion()
  const { props: checks, message } = useFieldError()
  const [error, setError] = useState(false)
  const reasonId = useId()

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const lines = order.lines
          .map(({ productId }) => ({ productId, quantity: Number(data.get(String(productId))) }))
          .filter(({ quantity }) => quantity > 0)
        setError(lines.length === 0)
        if (lines.length > 0) onSubmit(lines, String(data.get('reason')).trim())
      }}
    >
      {order.lines.map(({ productId, title, quantity }) => (
        <label key={productId} className="flex items-center justify-between gap-4 text-sm">
          <span>{t('returnQuantity', { title })}</span>
          <select
            name={String(productId)}
            defaultValue={0}
            className="h-11 rounded-lg border border-line bg-white px-3 hover:border-muted"
          >
            {Array.from({ length: quantity + 1 }, (_, count) => (
              <option key={count} value={count}>
                {number(count)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div>
        <label htmlFor={reasonId} className="mb-1.5 block text-sm font-bold">
          {t('returnReason')}
        </label>
        <textarea
          id={reasonId}
          name="reason"
          required
          maxLength={500}
          rows={3}
          className="w-full rounded-lg border border-line bg-white px-3.5 py-3 hover:border-muted aria-invalid:border-2 aria-invalid:border-ink"
          {...checks}
        />
        {message}
      </div>
      {error && (
        <FormError>{t('returnNone')}</FormError>
      )}
      <Button type="submit" loading={pending}>
        {t('requestReturn')}
      </Button>
    </form>
  )
}
