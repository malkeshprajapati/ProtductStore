import type { CSSProperties } from 'react'

/** A few options side by side, of which one is chosen. */
export function Choices<T extends string>({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string
  name: string
  value: T
  options: { value: T; label: string; help?: string; style?: CSSProperties }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold">{label}</legend>
      <div className={`grid gap-3 ${options.length % 3 === 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line p-3 text-sm transition-colors hover:border-muted has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="mt-0.5 size-4 shrink-0 accent-brand outline-none"
            />
            <span className="min-w-0">
              <span className="block font-bold" style={option.style}>
                {option.label}
              </span>
              {option.help && <span className="mt-0.5 block text-muted">{option.help}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
