import { useId, type ComponentProps } from 'react'
import { useFieldError } from './useFieldError'

export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  const id = useId()
  const { props: checks, message } = useFieldError()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        className="h-12 w-full rounded-lg border border-line bg-white px-3.5 transition-colors hover:border-muted aria-invalid:border-2 aria-invalid:border-ink"
        {...checks}
        {...props}
      />
      {message}
    </div>
  )
}
