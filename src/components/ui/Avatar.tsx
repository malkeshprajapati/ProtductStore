/** A person's initial, in place of a picture. */
export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand uppercase ${className}`}
    >
      {[...name.trim()][0] ?? '?'}
    </span>
  )
}
