import { cart, EMPTY_CART, parseCart } from '@/features/orders/cart'
import { parsePreference, preference } from '@/features/region/preference'
import { parseWishlist, wishlist } from '@/features/wishlist/wishlist'
import { syncPersonal } from '@/lib/synced'

/** Lets the cart, wishlist, country and language follow people between their devices. */
export function startPersonalSync() {
  const stops = [
    syncPersonal({
      value: cart,
      collection: 'carts',
      parse: parseCart,
      empty: EMPTY_CART,
      isEmpty: ({ lines, coupon }) => lines.length === 0 && !coupon,
      merge: (theirs, ours) => ({
        coupon: ours.coupon || theirs.coupon,
        lines: [
          ...theirs.lines.filter((it) => !ours.lines.some(({ id }) => id === it.id)),
          ...ours.lines,
        ],
      }),
    }),
    syncPersonal({
      value: wishlist,
      collection: 'wishlists',
      parse: parseWishlist,
      empty: { ids: [] },
      isEmpty: ({ ids }) => ids.length === 0,
      merge: (theirs, ours) => ({ ids: [...new Set([...ours.ids, ...theirs.ids])] }),
    }),
    syncPersonal({
      value: preference,
      collection: 'preferences',
      parse: parsePreference,
      empty: {},
      isEmpty: ({ country, language }) => !country && !language,
      merge: (theirs, ours) => ({
        country: ours.country ?? theirs.country,
        language: ours.language ?? theirs.language,
      }),
      // The login page is in it too.
      keep: true,
    }),
  ]
  return () => stops.forEach((stop) => stop())
}
