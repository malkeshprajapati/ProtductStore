import { Minus, Plus } from 'lucide-react'
import { useRegion } from '@/features/region/useRegion'

interface Props {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

const step =
  'grid w-11 place-items-center transition-colors hover:text-brand disabled:opacity-30'

/** A quantity from `min` to `max`. A typed number counts on Enter or on leaving the box. */
export function QuantityInput({ label, value, min, max, onChange }: Props) {
  const { t } = useRegion()
  // A value that has fallen out of range can still be moved back into it.
  const clamp = (next: number) => Math.max(min, Math.min(max, next))

  return (
    <div role="group" aria-label={label} className="flex h-11 w-fit rounded-pill border border-line">
      <button
        type="button"
        aria-label={t('less')}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - 1))}
        className={step}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        key={value}
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={1}
        defaultValue={value}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          event.currentTarget.blur()
        }}
        onBlur={({ currentTarget: input }) => {
          const next = input.valueAsNumber
          if (!Number.isFinite(next)) input.value = String(value)
          else if (next !== value) {
            const allowed = clamp(Math.round(next))
            input.value = String(allowed)
            if (allowed !== value) onChange(allowed)
          }
        }}
        className="w-12 [appearance:textfield] bg-transparent text-center font-bold [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label={t('more')}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + 1))}
        className={step}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}
