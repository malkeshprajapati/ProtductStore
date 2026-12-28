import { useState } from 'react'
import { ACTIVITY_LIMIT } from '@/features/store/activity'
import { PageHeader } from './components/controls'
import { formatTime } from './orders'
import { useStore } from './store'

export function ActivityPage() {
  const { activity } = useStore()
  const [q, setQ] = useState('')
  const found = activity.filter(({ by, text }) =>
    `${by} ${text}`.toLowerCase().includes(q.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeader title="Activity" />
      <p className="mb-4 text-sm text-muted">
        The last {ACTIVITY_LIMIT} changes made in the admin panel, latest first.
      </p>
      <input
        type="search"
        aria-label="Search activity"
        placeholder="Search by person or change"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        className="mb-4 h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm hover:border-muted"
      />
      {found.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-10 text-center text-muted">
          {activity.length === 0 ? 'No changes yet.' : 'Nothing matches this search.'}
        </p>
      ) : (
        <ol
          aria-label="Changes"
          className="divide-y divide-line rounded-2xl border border-line bg-white text-sm"
        >
          {found.map(({ at, by, text }, index) => (
            <li key={`${at}-${index}`} className="p-4 sm:flex sm:gap-6">
              <time dateTime={at} className="block w-40 shrink-0 text-muted">
                {formatTime(at)}
              </time>
              <p className="min-w-0 flex-1 break-words">{text}</p>
              <p className="shrink-0 text-muted">{by}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
