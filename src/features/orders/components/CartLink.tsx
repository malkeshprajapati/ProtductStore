import { ShoppingCart } from 'lucide-react'
import { NavLink } from 'react-router'
import { useRegion } from '@/features/region/useRegion'
import { useCart } from '../cart'

export function CartLink() {
  const { t, number } = useRegion()
  const count = useCart().lines.reduce((sum, { quantity }) => sum + quantity, 0)

  return (
    <NavLink
      to="/cart"
      aria-label={t('cartCount', { n: count })}
      className={({ isActive }) =>
        `relative grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface ${
          isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'
        }`
      }
    >
      <ShoppingCart className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute end-0 top-0.5 min-w-5 rounded-full bg-accent px-1 text-center text-xs leading-5 font-bold text-on-accent">
          {count > 99 ? `${number(99)}+` : number(count)}
        </span>
      )}
    </NavLink>
  )
}
