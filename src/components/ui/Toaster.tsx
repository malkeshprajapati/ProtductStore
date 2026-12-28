import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { dismissToast, useToasts, type Toast } from '@/lib/toast'

const SHOWN_FOR = 5_000

interface Labels {
  region: string
  dismiss: string
  retry: string
}

function Message({ toast, labels }: { toast: Toast; labels: Labels }) {
  const { id, kind, title, text, onRetry } = toast
  const failed = kind === 'error'
  const [held, setHeld] = useState(false)

  // Time to read it is not taken away while someone is pointing at it.
  useEffect(() => {
    if (failed || held) return
    const timer = window.setTimeout(() => dismissToast(id), SHOWN_FOR)
    return () => window.clearTimeout(timer)
  }, [id, failed, held])

  const Icon = failed ? CircleAlert : CircleCheck
  return (
    <div
      role={failed ? 'alert' : undefined}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 text-sm text-ink shadow-card transition duration-200 starting:translate-y-3 starting:opacity-0 ${
        failed ? 'border-ink' : 'border-line'
      }`}
    >
      <Icon className={`size-5 shrink-0 ${failed ? 'text-ink' : 'text-positive'}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        {text && <p className="mt-0.5 line-clamp-4 break-words text-muted">{text}</p>}
        {onRetry && (
          <button
            type="button"
            onClick={() => {
              dismissToast(id)
              onRetry()
            }}
            className="mt-2 font-bold text-brand hover:underline"
          >
            {labels.retry}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={labels.dismiss}
        onClick={() => dismissToast(id)}
        className="-m-2 grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  )
}

/** Where messages from `toast` appear. Always on the page, so that screen readers notice them. */
export function Toaster({ labels }: { labels: Labels }) {
  const toasts = useToasts()
  const list = (kind: Toast['kind']) =>
    toasts
      .filter((it) => it.kind === kind)
      .map((it) => <Message key={it.id} toast={it} labels={labels} />)

  return (
    <section
      aria-label={labels.region}
      className="pointer-events-none fixed inset-x-4 bottom-4 z-30 space-y-3 sm:start-auto sm:end-6 sm:bottom-6 sm:w-96"
    >
      <div className="space-y-3">{list('error')}</div>
      <div role="status" className="space-y-3">
        {list('success')}
      </div>
    </section>
  )
}
