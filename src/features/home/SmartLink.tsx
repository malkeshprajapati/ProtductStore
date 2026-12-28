import type { ComponentProps } from 'react'
import { Link } from 'react-router'

/** A link the owner entered: to a page of the store, or to another website. */
export function SmartLink({ to, ...props }: Omit<ComponentProps<'a'>, 'href'> & { to: string }) {
  return to.startsWith('/') ? <Link to={to} {...props} /> : <a href={to} rel="noopener" {...props} />
}
