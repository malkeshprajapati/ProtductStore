import { useState } from 'react'
import { Field } from '@/components/ui/Field'
import { categoryPath } from '@/features/products/categories'
import { DEFAULT_SITE } from '@/features/site/model'
import { useStore } from '../store'
import { SelectField } from './controls'

const OTHER = 'other'

/** Chooses where something leads: a place in the store, or an address. */
export function LinkField({
  name,
  value,
  onChange,
}: {
  name: string
  value: string
  onChange: (value: string) => void
}) {
  const { categories, site = DEFAULT_SITE } = useStore()
  const groups = [
    {
      label: 'Store',
      options: [
        ['/#products', 'All products'],
        ['/?sort=rating#products', 'Top rated products'],
        ['/#deals', 'Deals'],
      ],
    },
    {
      label: 'Categories',
      options: categories
        .filter(({ visible }) => visible)
        .map(({ slug, name: label }) => [categoryPath(slug), label]),
    },
    {
      label: 'Your pages',
      options: site.pages
        .filter(({ visible }) => visible)
        .map(({ slug, title }) => [`/pages/${encodeURIComponent(slug)}`, title]),
    },
  ]
  const known = groups.some(({ options }) => options.some(([url]) => url === value))
  const [other, setOther] = useState(value !== '' && !known)

  return (
    <div className="space-y-3">
      <SelectField
        label="Leads to"
        name={`${name}.to`}
        value={other ? OTHER : value}
        onChange={(event) => {
          const chosen = event.target.value
          setOther(chosen === OTHER)
          onChange(chosen === OTHER ? '' : chosen)
        }}
      >
        <option value="">Nowhere</option>
        {groups.map(
          ({ label, options }) =>
            options.length > 0 && (
              <optgroup key={label} label={label}>
                {options.map(([url, text]) => (
                  <option key={url} value={url}>
                    {text}
                  </option>
                ))}
              </optgroup>
            ),
        )}
        <option value={OTHER}>Another address…</option>
      </SelectField>
      {other && (
        <Field
          label="Address"
          name={`${name}.address`}
          required
          maxLength={500}
          placeholder="https://example.com, or /list/6 for a product"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  )
}
