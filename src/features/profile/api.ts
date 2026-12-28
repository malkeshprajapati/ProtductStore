import { queryOptions } from '@tanstack/react-query'
import { loadAccount } from '@/lib/firebase'

export const profileQuery = queryOptions({ queryKey: ['profile'], queryFn: loadAccount })
