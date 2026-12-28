import {
  useIsMutating,
  useMutation,
  useMutationState,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { describeChange, withActivity } from '@/features/store/activity'
import { updateStore } from '@/features/store/db'
import { catalogueOf, type StoreData } from '@/features/store/model'
import { fetchOriginal, storeQuery } from '@/features/store/query'
import { explainProblem } from '@/lib/problem'
import { getSession } from '@/lib/session'
import { toast } from '@/lib/toast'

/** The store being edited. Admin pages render only once it has loaded. */
export const useStore = () => useSuspenseQuery(storeQuery).data

const SAVE_KEY = ['store', 'save']
export type Change = (store: StoreData) => StoreData

interface SaveOptions {
  /** Names what is being saved, for `isSaving`, where a page has several buttons. */
  key?: string
  /**
   * Done when it is saved, but before any page shows the change. To leave the page of something
   * that was deleted.
   */
  leave?: () => void | Promise<void>
  onSuccess?: () => void
  onError?: () => void
  onSettled?: () => void
}

interface Save extends Pick<SaveOptions, 'key' | 'leave'> {
  change: Change | null
  retry: () => void
}

/**
 * Saves a change and logs it, then refreshes the storefront, and says how it went. Pass null for
 * the original catalogue.
 */
export function useSaveStore() {
  const client = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationKey: SAVE_KEY,
    mutationFn: async ({ change }: Save) => {
      const by = getSession()?.user.name || 'Unknown'
      const edit = change ?? replaceCatalogue(await fetchOriginal())
      let done = ''
      const store = await updateStore(
        (current) => {
          const next = edit(current)
          done = next === current ? '' : describeChange(current, next)
          return withActivity(current, next, by)
        },
        await client.ensureQueryData(storeQuery),
      )
      return { store, done }
    },
    onSuccess: async ({ store, done }, { leave }) => {
      await leave?.()
      client.setQueryData(storeQuery.queryKey, store)
      void client.invalidateQueries({ queryKey: ['products'] })
      toast({
        kind: 'success',
        topic: 'save',
        title: done ? 'Saved' : 'Nothing to save',
        text: done || 'Everything was already up to date.',
      })
    },
    onError: (error, { retry }) => {
      const reason = explainProblem(error)
      toast({
        kind: 'error',
        topic: 'save',
        title: 'Not saved',
        text: reason.text,
        onRetry: reason.retry ? retry : undefined,
      })
    },
  })
  const saving = useMutationState({
    filters: { mutationKey: SAVE_KEY, status: 'pending' },
    select: ({ state }) => (state.variables as Save | undefined)?.key,
  })

  function save(change: Change | null, options: SaveOptions = {}) {
    const { key, leave, ...callbacks } = options
    mutate({ change, key, leave, retry: () => save(change, options) }, callbacks)
  }
  return {
    mutate: save,
    /** Whether this page's last change is being saved. */
    isPending,
    /** Whether the change with this key is being saved. */
    isSaving: (key: string) => saving.includes(key),
  }
}

/** Whether anything is being saved. */
export const useIsSaving = () => useIsMutating({ mutationKey: SAVE_KEY }) > 0

/** Swaps in another store's catalogue and settings, and keeps this one's orders and customers. */
export const replaceCatalogue =
  (other: StoreData): Change =>
  (store) => ({ ...store, ...catalogueOf(other) })
