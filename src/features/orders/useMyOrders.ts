import { useQuery } from '@tanstack/react-query'
import { profileQuery } from '@/features/profile/api'
import { useRegion } from '@/features/region/useRegion'
import { ordersQuery } from './api'

export function useMyOrders() {
  const { language } = useRegion()
  const user = useQuery(profileQuery)
  const orders = useQuery(ordersQuery(user.data?.id, language))
  return {
    orders: orders.data,
    /** Whether a newer list is on its way. */
    refreshing: orders.isFetching,
    failed: (user.isError && !user.data) || orders.isError,
    retry: () => {
      if (user.isError) void user.refetch()
      if (orders.isError) void orders.refetch()
    },
  }
}
