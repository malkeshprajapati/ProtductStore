import { CircleAlert } from 'lucide-react'

export function FormError({ children }: { children: string }) {
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-brand-soft p-3 text-sm font-bold">
      <CircleAlert className="size-5 shrink-0 text-brand" aria-hidden />
      {children}
    </p>
  )
}
