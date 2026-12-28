import { createPersisted } from '@/lib/persisted'

export interface CartLine {
  id: number
  quantity: number
}

export interface Cart {
  lines: CartLine[]
  /** A coupon code as entered, valid or not. */
  coupon: string
}

export const EMPTY_CART: Cart = { lines: [], coupon: '' }

export const parseCart = (value: unknown): Cart => {
  const saved = value as Partial<Cart> | null
  if (!Array.isArray(saved?.lines)) return EMPTY_CART
  return {
    lines: saved.lines.filter(
      (it) => Number.isInteger(it?.id) && Number.isInteger(it.quantity) && it.quantity > 0,
    ),
    coupon: typeof saved.coupon === 'string' ? saved.coupon : '',
  }
}

export const cart = createPersisted<Cart>('store.cart', parseCart)

export const useCart = cart.use
export const getCart = cart.get

/** Sets how many of a product are in the cart. Zero removes it. */
export function setQuantity(id: number, quantity: number) {
  const current = cart.get()
  const others = current.lines.filter((line) => line.id !== id)
  const index = current.lines.findIndex((line) => line.id === id)
  if (quantity > 0) others.splice(index === -1 ? others.length : index, 0, { id, quantity })
  cart.set({ ...current, lines: others })
}

export const setCoupon = (coupon: string) => cart.set({ ...cart.get(), coupon })
export const clearCart = () => cart.set(EMPTY_CART)
