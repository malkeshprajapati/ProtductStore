import { useEffect, useEffectEvent, useRef } from 'react'
import { Button } from '@/components/ui/Button'

interface Props {
  loading: boolean
  failed: boolean
  onLoadMore: () => void
}

/** Loads the next page as it nears the viewport; the button covers keyboard use and retries. */
export function InfiniteScrollTrigger({ loading, failed, onLoadMore }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const loadMore = useEffectEvent(onLoadMore)
  const idle = !loading && !failed

  useEffect(() => {
    if (!idle || !ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMore()
      },
      { rootMargin: '600px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [idle])

  return (
    <div ref={ref} className="mt-10 flex flex-col items-center gap-3">
      {failed && <p role="alert">More products did not load.</p>}
      <Button variant="secondary" disabled={loading} onClick={onLoadMore}>
        {loading ? 'Loading…' : failed ? 'Try again' : 'Load more'}
      </Button>
    </div>
  )
}
