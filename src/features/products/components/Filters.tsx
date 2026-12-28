import { X } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useRegion } from '@/features/region/useRegion'
import {
  countRefinements,
  NO_REFINEMENTS,
  RATINGS,
  type CatalogFilters,
  type Refinements,
} from '../filters'

interface Props {
  filters: CatalogFilters
  onChange: (change: Partial<Refinements>) => void
}

const heading = 'mb-3 text-sm font-bold'
const box = 'size-4.5 shrink-0 accent-brand'

/** Every way to narrow the list. Each change applies at once. */
export function FilterPanel({
  filters,
  onChange,
  brands,
  total,
  onClose,
  ...props
}: Props & {
  id: string
  brands: { name: string; count: number }[]
  total?: number
  onClose: () => void
}) {
  const { t, number, country } = useRegion()
  const ratingId = useId()
  const { currency } = country

  const priceField = (name: 'min' | 'max') => (
    <Field
      // Follows changes made elsewhere, such as removing the filter.
      key={`${name}-${filters[name]}`}
      label={t(name === 'min' ? 'priceFrom' : 'priceTo')}
      name={name}
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      defaultValue={filters[name]}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={({ currentTarget: input }) => {
        const amount = input.valueAsNumber
        const next = Number.isFinite(amount) && amount >= 0 ? amount : undefined
        if (next === undefined) input.value = ''
        if (next !== filters[name]) onChange({ [name]: next, currency })
      }}
    />
  )

  return (
    <section
      aria-label={t('filters')}
      className="mb-6 rounded-2xl border border-line bg-surface p-5 sm:p-6"
      {...props}
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <fieldset className="min-w-0">
          <legend className={heading}>{t('priceIn', { currency })}</legend>
          <div className="grid grid-cols-2 gap-3">
            {priceField('min')}
            {priceField('max')}
          </div>
        </fieldset>
        {brands.length > 0 && (
          <fieldset className="min-w-0">
            <legend className={heading}>{t('brand')}</legend>
            <ul className="max-h-44 overflow-y-auto rounded-lg border border-line bg-white p-2 text-sm">
              {brands.map(({ name, count }) => (
                <li key={name}>
                  <label className="flex min-h-9 items-center gap-3 rounded px-2 hover:bg-surface">
                    <input
                      type="checkbox"
                      className={box}
                      checked={filters.brands.includes(name)}
                      onChange={({ target }) =>
                        onChange({
                          brands: target.checked
                            ? [...filters.brands, name]
                            : filters.brands.filter((it) => it !== name),
                        })
                      }
                    />
                    <bdi className="min-w-0 flex-1 break-words">{name}</bdi>
                    <span className="text-muted">{number(count)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        <div className="min-w-0">
          <label htmlFor={ratingId} className={`block ${heading}`}>
            {t('rating')}
          </label>
          <select
            id={ratingId}
            value={filters.rating}
            onChange={({ target }) => onChange({ rating: Number(target.value) })}
            className="h-12 w-full rounded-lg border border-line bg-white px-3.5"
          >
            <option value={0}>{t('anyRating')}</option>
            {RATINGS.map((value) => (
              <option key={value} value={value}>
                {t('ratingFrom', { n: number(value) })}
              </option>
            ))}
          </select>
          <label className="mt-4 flex min-h-11 items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              className={box}
              checked={filters.inStock}
              onChange={({ target }) => onChange({ inStock: target.checked })}
            />
            {t('inStockOnly')}
          </label>
        </div>
      </div>
      <Button className="mt-6 w-full sm:w-auto" onClick={onClose}>
        {total === undefined ? t('done') : t('showProducts', { n: total })}
      </Button>
    </section>
  )
}

/** What the list is narrowed by, each with a way to undo it. */
export function ActiveFilters({ filters, onChange }: Props) {
  const { t, money, number } = useRegion()
  if (countRefinements(filters) === 0) return null

  const { brands, min, max, rating, inStock } = filters
  const chips: { name: string; undo: Partial<Refinements> }[] = brands.map((name) => ({
    name,
    undo: { brands: brands.filter((it) => it !== name) },
  }))
  if (min !== undefined || max !== undefined) {
    chips.push({
      name:
        max === undefined
          ? t('priceOver', { min: money(min!) })
          : min === undefined
            ? t('priceUnder', { max: money(max) })
            : t('priceBetween', { min: money(min), max: money(max) }),
      undo: { min: undefined, max: undefined, currency: '' },
    })
  }
  if (rating) chips.push({ name: t('ratingFrom', { n: number(rating) }), undo: { rating: 0 } })
  if (inStock) chips.push({ name: t('inStockOnly'), undo: { inStock: false } })

  return (
    <ul className="mb-6 flex flex-wrap items-center gap-2 text-sm">
      {chips.map(({ name, undo }) => (
        <li key={name} className="max-w-full">
          <button
            type="button"
            aria-label={t('removeFilter', { name })}
            onClick={() => onChange(undo)}
            className="flex min-h-10 max-w-full items-center gap-2 rounded-full bg-brand-soft px-4 font-bold text-brand hover:bg-brand hover:text-white"
          >
            <bdi className="truncate">{name}</bdi>
            <X className="size-4 shrink-0" aria-hidden />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => onChange(NO_REFINEMENTS)}
          className="min-h-10 px-3 font-bold text-muted hover:text-ink hover:underline"
        >
          {t('clearFilters')}
        </button>
      </li>
    </ul>
  )
}
