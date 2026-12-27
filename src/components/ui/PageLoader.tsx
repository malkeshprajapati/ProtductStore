import { LoaderCircle } from 'lucide-react'

export function PageLoader() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <LoaderCircle className="size-8 animate-spin text-brand" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  )
}
