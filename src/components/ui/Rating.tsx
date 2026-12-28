import { Star } from 'lucide-react'
import { useRegion } from '@/features/region/useRegion'

const STARS = [1, 2, 3, 4, 5]

function Row({ className }: { className: string }) {
  return (
    <span className={`flex w-max ${className}`}>
      {STARS.map((star) => (
        <Star key={star} className="size-4 fill-current" strokeWidth={0} />
      ))}
    </span>
  )
}

/** Star rating out of five, drawn to the exact fraction. */
export function Rating({ value }: { value: number }) {
  const { t } = useRegion()
  return (
    <span role="img" aria-label={t('rated', { n: value })} className="relative inline-block">
      <Row className="text-line" />
      <span
        className="absolute inset-y-0 start-0 overflow-hidden"
        style={{ width: `${(value / 5) * 100}%` }}
      >
        <Row className="text-brand" />
      </span>
    </span>
  )
}
