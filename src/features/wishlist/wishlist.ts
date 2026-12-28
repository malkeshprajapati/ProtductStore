import { createPersisted } from '@/lib/persisted'

export interface Wishlist {
  /** Of products, latest first. */
  ids: number[]
}

export const parseWishlist = (value: unknown): Wishlist => {
  // It was once a plain list.
  const ids: unknown = Array.isArray(value) ? value : (value as Partial<Wishlist> | null)?.ids
  return { ids: Array.isArray(ids) ? ids.filter((id) => Number.isInteger(id)) : [] }
}

/** The most the account's record accepts. */
const LIMIT = 500

export const wishlist = createPersisted<Wishlist>('store.wishlist', parseWishlist)

export const useWishlist = () => wishlist.use().ids

export function toggleWishlist(id: number) {
  const { ids } = wishlist.get()
  wishlist.set({
    ids: ids.includes(id) ? ids.filter((it) => it !== id) : [id, ...ids].slice(0, LIMIT),
  })
}
