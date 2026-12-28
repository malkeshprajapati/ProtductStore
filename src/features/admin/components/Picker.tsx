import { ArrowUp, X } from 'lucide-react'
import { IconButton, SelectField } from './controls'

interface PickerProps<T> {
  label: string
  options: { value: T; label: string }[]
  value: T[]
  max: number
  /** Explains what shoppers see when nothing is chosen. */
  automatic: string
  onChange: (value: T[]) => void
}

/** Chooses a few items, in order. */
export function Picker<T extends string | number>({
  label,
  options,
  value,
  max,
  automatic,
  onChange,
}: PickerProps<T>) {
  const chosen = value.flatMap((id) => options.find((option) => option.value === id) ?? [])
  const ids = chosen.map((option) => option.value)

  return (
    <div>
      <SelectField
        label={`${label} (up to ${max})`}
        value=""
        disabled={chosen.length >= max}
        onChange={(event) => {
          const added = options.find((option) => String(option.value) === event.target.value)
          if (added) onChange([...ids, added.value])
        }}
      >
        <option value="">{chosen.length >= max ? 'Remove one to add another' : 'Add…'}</option>
        {options
          .filter((option) => !ids.includes(option.value))
          .map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
      </SelectField>
      {chosen.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{automatic}</p>
      ) : (
        <ol aria-label={label} className="mt-3 divide-y divide-line rounded-lg border border-line">
          {chosen.map((option, index) => (
            <li key={option.value} className="flex items-center gap-1 py-1 pr-1 pl-3.5 text-sm">
              <span className="mr-auto min-w-0 truncate">
                {index + 1}. {option.label}
              </span>
              <IconButton
                label={`Move ${option.label} up`}
                disabled={index === 0}
                onClick={() => onChange(swapUp(ids, index))}
              >
                <ArrowUp className="size-4" aria-hidden />
              </IconButton>
              <IconButton
                label={`Remove ${option.label}`}
                onClick={() => onChange(ids.filter((id) => id !== option.value))}
              >
                <X className="size-4" aria-hidden />
              </IconButton>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

const swapUp = <T,>(items: T[], index: number) => {
  const next = [...items]
  next.splice(index - 1, 0, ...next.splice(index, 1))
  return next
}
