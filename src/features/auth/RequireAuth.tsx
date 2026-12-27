import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/lib/session'

export function RequireAuth() {
  const session = useSession()
  const { pathname, search } = useLocation()
  return session ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname + search }} />
}
