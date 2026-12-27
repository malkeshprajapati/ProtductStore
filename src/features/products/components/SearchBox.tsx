import { Search } from 'lucide-react'
import { useEffect, useRef } from 'react'

const DEBOUNCE_MS = 300

/** Search-as-you-type. Uncontrolled, so a slow render never drops keystrokes. */
export function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef<number>(undefined)
  const committed = useRef(value)

  const commit = () => {
    window.clearTimeout(timer.current)
    const next = input.current?.value.trim() ?? ''
    if (next === committed.current) return
    committed.current = next
    onSearch(next)
  }

  // Follow changes made elsewhere, such as the back button or a category click.
  useEffect(() => {
    if (value === committed.current) return
    window.clearTimeout(timer.current)
    committed.current = value
    if (input.current) input.current.value = value
  }, [value])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <form
      role="search"
      className="relative min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault()
        commit()
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <input
        ref={input}
        type="search"
        aria-label="Search products"
        placeholder="Search products"
        defaultValue={value}
        onChange={() => {
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(commit, DEBOUNCE_MS)
        }}
        className="h-11 w-full rounded-full border border-line bg-surface pr-4 pl-11 text-sm transition-colors hover:border-muted focus:bg-white"
      />
    </form>
  )
}
