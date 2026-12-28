import { LoaderCircle } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { useFieldError } from '@/components/ui/useFieldError'

const box =
  'w-full rounded-lg border border-line bg-white px-3.5 transition-colors hover:border-muted aria-invalid:border-2 aria-invalid:border-ink'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <title>{`${title} · Admin`}</title>
      <h1 className="text-2xl font-bold break-words sm:text-3xl">{title}</h1>
      {/* On a phone, several buttons share the full width; one stays beside the title. */}
      {children && (
        <div className="flex flex-wrap items-center gap-3 max-sm:has-[>:nth-child(2)]:w-full max-sm:has-[>:nth-child(2)]:*:grow">
          {children}
        </div>
      )}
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
  const { props: checks, message } = useFieldError()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <textarea id={id} rows={4} className={`${box} block py-3`} {...checks} {...props} />
      {message}
    </div>
  )
}

export function SelectField({
  label,
  onChange,
  ...props
}: ComponentProps<'select'> & { label: string }) {
  const id = useId()
  const {
    props: { onInput: clear, ...checks },
    message,
  } = useFieldError()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <select
        id={id}
        className={`${box} h-12`}
        {...checks}
        {...props}
        // Not on input, which comes first: drawing it again then would undo the choice.
        onChange={(event) => {
          clear(event)
          onChange?.(event)
        }}
      />
      {message}
    </div>
  )
}

export function Checkbox({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="flex w-fit items-center gap-3 text-sm font-bold">
      <input type="checkbox" className="size-5 shrink-0 accent-brand" {...props} />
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
  loading = false,
  disabled,
  children,
  ...props
}: ComponentProps<'button'> & { label: string; loading?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={`grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-brand-soft hover:text-brand disabled:pointer-events-none ${
        loading ? '' : 'disabled:opacity-30'
      } ${className}`}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-4.5 animate-spin text-brand" aria-hidden />
      ) : (
        children
      )}
    </button>
  )
}

/** Opens files. It is busy until `onFiles` is done with them. */
export function UploadButton({
  children,
  accept,
  multiple,
  onFiles,
}: {
  children: ReactNode
  accept: string
  multiple?: boolean
  onFiles: (files: File[]) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  return (
    <label
      className={`relative inline-flex h-11 w-fit items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-bold transition-colors focus-within:outline-2 focus-within:outline-brand ${
        busy ? 'text-transparent' : 'cursor-pointer hover:border-brand hover:text-brand'
      }`}
    >
      {children}
      {busy && (
        <LoaderCircle
          className="absolute inset-0 m-auto size-5 animate-spin text-brand"
          aria-hidden
        />
      )}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={busy}
        aria-busy={busy || undefined}
        className="sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          if (files.length === 0) return
          setBusy(true)
          void onFiles(files).finally(() => setBusy(false))
        }}
      />
    </label>
  )
}
