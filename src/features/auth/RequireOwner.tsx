import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/lib/session'

/** The admin panel has a login of its own, which accepts only the owner. */
export function RequireOwner() {
  const session = useSession()
  const { pathname, search } = useLocation()
  return session ? (
    <Outlet />
  ) : (
    <Navigate to="/admin/login" replace state={{ from: pathname + search }} />
  )
}
