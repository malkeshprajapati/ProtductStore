import { Heart } from 'lucide-react'
import { useRegion } from '@/features/region/useRegion'
import { toggleWishlist, useWishlist } from './wishlist'

interface Props {
  product: { id: number; title: string }
  className?: string
}

export function WishlistButton({ product: { id, title }, className = '' }: Props) {
  const { t } = useRegion()
  const saved = useWishlist().includes(id)
  return (
    <button
      type="button"
      aria-label={t('saveItem', { title })}
      aria-pressed={saved}
      onClick={() => toggleWishlist(id)}
      className={`grid size-10 shrink-0 place-items-center rounded-full bg-white transition-colors hover:text-brand ${
        saved ? 'text-brand' : 'text-muted'
      } ${className}`}
    >
      <Heart className={`size-5 ${saved ? 'fill-current' : ''}`} aria-hidden />
    </button>
  )
}
