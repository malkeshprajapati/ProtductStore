import { ShoppingBag } from 'lucide-react'
import type { Site } from './model'

/** The store's logo and name. `className` sets the size of the text. */
export function Logo({
  site: { name, logo, showName },
  onDark,
  className = '',
}: {
  site: Pick<Site, 'name' | 'logo' | 'showName'>
  onDark?: boolean
  className?: string
}) {
  const named = showName || !logo
  return (
    <span className={`flex min-w-0 items-center gap-2 font-bold ${className}`}>
      {logo ? (
        <img
          src={logo}
          alt={named ? '' : name}
          // A dark logo would vanish on a dark background.
          className={`h-9 max-w-36 min-w-0 object-contain ${onDark ? 'rounded-lg bg-white p-1' : ''}`}
        />
      ) : (
        <ShoppingBag className="size-7 shrink-0" aria-hidden />
      )}
      {named && <bdi className="truncate">{name}</bdi>}
    </span>
  )
}
