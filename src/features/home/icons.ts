import {
  BadgeCheck,
  Gift,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Store,
  Tag,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import type { PerkIcon } from './model'

export const ICONS: Record<PerkIcon, { icon: LucideIcon; label: string }> = {
  delivery: { icon: Truck, label: 'Delivery van' },
  returns: { icon: RotateCcw, label: 'Return arrow' },
  secure: { icon: ShieldCheck, label: 'Shield' },
  support: { icon: Headphones, label: 'Headphones' },
  quality: { icon: BadgeCheck, label: 'Quality badge' },
  gift: { icon: Gift, label: 'Gift' },
  price: { icon: Tag, label: 'Price tag' },
  store: { icon: Store, label: 'Shop' },
}
