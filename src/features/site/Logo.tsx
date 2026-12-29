import { ShoppingBag } from 'lucide-react'
import { lookOf, type Site } from './model'

/** The store's logo and name. `className` sets the size of the text. */
export function Logo({
  site,
  onDark,
  className = '',
}: {
  site: Pick<Site, 'name' | 'logo' | 'showName' | 'look'>
  onDark?: boolean
  className?: string
}) {
  const { name, showName } = site
  const { darkLogo } = lookOf(site)
  const logo = (onDark && darkLogo) || site.logo
  const named = showName || !logo
  return (
    <span className={`flex min-w-0 items-center gap-2 font-bold ${className}`}>
      {logo ? (
        <img
          src={logo}
          alt={named ? '' : name}
          // A dark logo would vanish on a dark background.
          className={`h-9 max-w-36 min-w-0 object-contain ${onDark && !darkLogo ? 'rounded-lg bg-white p-1' : ''}`}
        />
      ) : (
        <ShoppingBag className="size-7 shrink-0" aria-hidden />
      )}
      {named && <bdi className="truncate">{name}</bdi>}
    </span>
  )
}
