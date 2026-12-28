import { useId, type ComponentProps, type ReactNode } from 'react'

const box =
  'w-full rounded-lg border border-line bg-white px-3.5 transition-colors hover:border-muted'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <title>{`${title} · Admin`}</title>
      <h1 className="text-2xl font-bold break-words sm:text-3xl">{title}</h1>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  )
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="mb-5 text-lg font-bold">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

export function TextArea({ label, ...props }: ComponentProps<'textarea'> & { label: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <textarea id={id} rows={4} className={`${box} py-3`} {...props} />
    </div>
  )
}

export function SelectField({ label, ...props }: ComponentProps<'select'> & { label: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <select id={id} className={`${box} h-12`} {...props} />
    </div>
  )
}

export function Checkbox({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="flex w-fit items-center gap-3 text-sm font-bold">
      <input type="checkbox" className="size-5 accent-brand" {...props} />
      {label}
    </label>
  )
}

export function Badge({ positive, children }: { positive?: boolean; children: ReactNode }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
        positive ? 'bg-positive-soft' : 'bg-line/60'
      }`}
    >
      {children}
    </span>
  )
}

export function IconButton({
  label,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-brand-soft hover:text-brand disabled:pointer-events-none disabled:opacity-30 ${className}`}
      {...props}
    />
  )
}
