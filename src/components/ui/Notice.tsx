import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

interface NoticeProps {
  title: string
  children: ReactNode
  action?: ReactNode
}

/** Full-width message for error and empty states. */
export function Notice({ title, children, action }: NoticeProps) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl bg-surface px-6 py-14 text-center">
      <CircleAlert className="size-8 text-brand" aria-hidden />
      <h2 className="mt-4 text-lg font-bold">{title}</h2>
      <p className="mt-1 mb-6 max-w-md text-muted">{children}</p>
      {action}
    </div>
  )
}
