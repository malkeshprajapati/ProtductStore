import type { ReactNode } from 'react'

/** A grey shape in the place of something that is loading. `light` is for dark or grey panels. */
export function Skeleton({ className = '', light }: { className?: string; light?: boolean }) {
  // Another rounding would not reliably win over this one.
  const rounded = className.includes('rounded') ? '' : 'rounded-lg'
  return (
    <div
      aria-hidden
      className={`animate-pulse ${rounded} ${light ? 'bg-white/70' : 'bg-line/70'} ${className}`}
    />
  )
}

/** In the place of a line of text. `className` gives the height of the line and its margins. */
export function SkeletonLine({
  className = 'h-5',
  width = 'w-1/2',
  light,
}: {
  className?: string
  width?: string
  light?: boolean
}) {
  return (
    <div className={`flex items-center ${className}`}>
      <Skeleton light={light} className={`h-3/5 max-w-full ${width}`} />
    </div>
  )
}

/** In the place of a form field. */
export function SkeletonField() {
  return (
    <div>
      <SkeletonLine className="mb-1.5 h-5" width="w-24" />
      <Skeleton className="h-12" />
    </div>
  )
}

/** Says once, to those who cannot see the shapes, that something is loading. */
export function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-label={label}>
      {children}
    </div>
  )
}
