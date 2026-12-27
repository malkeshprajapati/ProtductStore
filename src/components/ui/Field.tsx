import { useId, type ComponentProps } from 'react'

export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        className="h-11 w-full rounded-lg border border-line bg-white px-3.5 transition-colors hover:border-muted"
        {...props}
      />
    </div>
  )
}
