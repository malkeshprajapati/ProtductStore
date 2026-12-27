import { isRouteErrorResponse, useRouteError } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'

export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <title>{notFound ? 'Page not found · Store' : 'Error · Store'}</title>
      <Notice
        title={notFound ? 'Page not found' : 'Something went wrong'}
        action={
          <ButtonLink to="/" reloadDocument>
            Back to products
          </ButtonLink>
        }
      >
        {notFound
          ? 'The page you are looking for does not exist.'
          : 'An unexpected error occurred. Reloading usually fixes it.'}
      </Notice>
    </main>
  )
}
