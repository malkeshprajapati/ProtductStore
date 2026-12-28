import {
  mutationOptions,
  useMutation,
  useMutationState,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { withActivity } from '@/features/store/activity'
import { updateStore } from '@/features/store/db'
import { catalogueOf, type StoreData } from '@/features/store/model'
import { fetchOriginal, storeQuery } from '@/features/store/query'
import { getSession } from '@/lib/session'

/** The store being edited. Admin pages render only once it has loaded. */
export const useStore = () => useSuspenseQuery(storeQuery).data

const SAVE_KEY = ['store', 'save']
export type Change = (store: StoreData) => StoreData

/** Saves a change and logs it, then refreshes the storefront. Pass null for the original catalogue. */
export function useSaveStore() {
  const client = useQueryClient()
  return useMutation(
    mutationOptions({
      mutationKey: SAVE_KEY,
      mutationFn: async (change: Change | null) => {
        const by = getSession()?.user.name || 'Unknown'
        const edit = change ?? replaceCatalogue(await fetchOriginal())
        return updateStore(
          (store) => withActivity(store, edit(store), by),
          await client.ensureQueryData(storeQuery),
        )
      },
      onSuccess: (store) => {
        client.setQueryData(storeQuery.queryKey, store)
        void client.invalidateQueries({ queryKey: ['products'] })
      },
    }),
  )
}

/** Swaps in another store's catalogue and settings, and keeps this one's orders and customers. */
export const replaceCatalogue =
  (other: StoreData): Change =>
  (store) => ({ ...store, ...catalogueOf(other) })

export const useSaveStatus = () =>
  useMutationState({
    filters: { mutationKey: SAVE_KEY },
    select: ({ state }) => state.status,
  }).at(-1)
