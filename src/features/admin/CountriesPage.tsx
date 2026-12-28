import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { countryName, formatMoney, LANGUAGES, quote } from '@/features/region/model'
import { Badge, PageHeader } from './components/controls'
import { useStore } from './store'

export function CountriesPage() {
  const { regions } = useStore()
  const { countries, defaultCountry, rates } = regions

  return (
    <>
      <PageHeader title="Countries">
        <ButtonLink to="/admin/countries/new">
          <Plus className="size-4" aria-hidden />
          Add country
        </ButtonLink>
      </PageHeader>
      <p className="mb-4 text-sm text-muted">
        Shoppers start in the country their browser suggests, or else in the default one, and can
        switch in the header. Exchange rates do not update by themselves.
      </p>
      <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="stacked w-full sm:min-w-3xl text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              {['Country', 'US$1 equals', 'Tax', 'Language', 'A US$100 product', 'Status'].map(
                (heading) => (
                  <th key={heading} scope="col" className="p-3.5">
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {countries.map((country) => {
              const { code, currency, tax, language, enabled } = country
              const example = quote({ price: 100, discountPercentage: 0 }, country, regions).list
              return (
                <tr key={code} className="hover:bg-surface">
                  <td className="p-3.5">
                    <Link
                      to={`/admin/countries/${code}`}
                      className="font-bold hover:text-brand hover:underline"
                    >
                      {countryName(code)}
                    </Link>
                    {code === defaultCountry && <span className="text-muted"> (default)</span>}
                  </td>
                  <td data-label="US$1 equals" className="p-3.5">
                    {rates[currency]} {currency}
                  </td>
                  <td data-label="Tax" className="p-3.5">
                    {tax.rate > 0
                      ? `${tax.rate}% ${tax.name}, ${tax.included ? 'included' : 'added'}`
                      : 'None shown'}
                  </td>
                  <td data-label="Language" className="p-3.5">{LANGUAGES[language]}</td>
                  <td data-label="A US$100 product" className="p-3.5">{formatMoney(example, country, 'en')}</td>
                  <td data-label="Status" className="p-3.5">
                    <Badge positive={enabled}>{enabled ? 'Open' : 'Closed'}</Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
