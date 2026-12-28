import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Category, Product } from '@/features/products/api'
import { request } from '@/lib/api-client'
import { readStore, updateStore } from './db'
import { createStore, type StoreData } from './model'

export async function fetchOriginal() {
  const [{ products }, categories] = await Promise.all([
    request<{ products: Product[] }>('products?limit=0'),
    request<Category[]>('products/categories'),
  ])
  return createStore(
    products,
    categories.map(({ slug }) => slug),
  )
}

export const storeQuery = queryOptions({
  queryKey: ['store'],
  // A failed read must surface here: editing the original catalogue instead would overwrite work.
  queryFn: async () => (await readStore()) ?? (await fetchOriginal()),
  // Orders arrive from other people, so look again when the page is next visited.
  staleTime: 60_000,
})

/** For what shoppers do to the store, such as ordering. The first change saves the catalogue. */
export function useChangeStore() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (change: (store: StoreData) => StoreData) =>
      updateStore(change, (await readStore()) ?? (await fetchOriginal())),
    onSuccess: (store) => client.setQueryData(storeQuery.queryKey, store),
    // After a failure too: the usual cause is that what is on screen is out of date.
    onSettled: () => client.invalidateQueries({ queryKey: ['products'] }),
  })
}
