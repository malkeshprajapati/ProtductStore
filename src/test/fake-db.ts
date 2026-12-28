import type { StoreData } from '@/features/store/model'

/** Stands in for features/store/db in page tests: one store, in memory, seen whole. */
let saved: StoreData | null = null

export const clearStore = () => {
  saved = null
}
export const readStore = async () => saved
export const readCatalogue = readStore
export const readCoupon = async (code: string) =>
  saved?.coupons.find((coupon) => coupon.code === code) ?? null
export async function updateStore(change: (store: StoreData) => StoreData, initial: StoreData) {
  const changed = JSON.parse(JSON.stringify(change(saved ?? initial))) as StoreData
  saved = changed
  return changed
}
export const subscribeToStore = () => () => {}
