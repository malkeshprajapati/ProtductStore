import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { failField } from '@/components/ui/failField'
import { countryName, isLanguage, LANGUAGES, type Country } from '@/features/region/model'
import type { StoreData } from '@/features/store/model'
import { COUNTRY_OPTIONS, CURRENCY_OPTIONS } from './codes'
import { Checkbox, PageHeader, Panel, SelectField } from './components/controls'
import { Dialog } from './components/Dialog'
import { UnsavedDialog } from './components/UnsavedDialog'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

/** Drops the prices set for a country, which mean nothing in another currency. */
const withoutPrices = (products: StoreData['products'], code: string) =>
  products.map((product) => {
    if (product.prices?.[code] === undefined) return product
    const prices = { ...product.prices }
    delete prices[code]
    return { ...product, prices }
  })

function readCountry(data: FormData, code: string): Country {
  const number = (name: string) => Number(data.get(name))
  const language = data.get('language')
  const freeOver = String(data.get('freeOver') ?? '').trim()
  return {
    code,
    currency: String(data.get('currency')),
    language: isLanguage(language) ? language : 'en',
    enabled: data.has('enabled'),
    tax: {
      name: String(data.get('taxName')).trim(),
      rate: number('taxRate'),
      included: data.has('taxIncluded'),
    },
    wholePrices: data.has('wholePrices'),
    shipping: {
      fee: number('fee'),
      freeOver: freeOver === '' ? null : Number(freeOver),
      minDays: number('minDays'),
      maxDays: number('maxDays'),
    },
  }
}

function Editor({ country }: { country?: Country }) {
  const { regions, products } = useStore()
  const save = useSaveStore()
  const navigate = useNavigate()
  const { blocker, setDirty } = useUnsavedGuard()
  const [currency, setCurrency] = useState(country?.currency ?? '')
  const [removing, setRemoving] = useState(false)

  const isDefault = country?.code === regions.defaultCountry
  const sharing = regions.countries.filter(
    (it) => it.currency === currency && it.code !== country?.code,
  )
  const ownPrices = country
    ? products.filter(({ prices }) => prices?.[country.code] !== undefined).length
    : 0

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const next = readCountry(data, country?.code ?? String(data.get('code')))
    const makeDefault = isDefault || data.has('default')
    if (next.shipping.maxDays < next.shipping.minDays) {
      return failField(form, 'maxDays', 'This is shorter than the shortest time.')
    }
    if (next.tax.rate > 0 && !next.tax.name) {
      return failField(form, 'taxName', 'Enter the name of the tax, such as VAT.')
    }
    // The default country is where everyone else lands, so it is always open.
    if (makeDefault) next.enabled = true
    const rate = next.currency === 'USD' ? 1 : Number(data.get('rate'))

    save.mutate(
      (store) => {
        const { countries, rates, defaultCountry } = store.regions
        const previous = countries.find(({ code }) => code === next.code)
        return {
          ...store,
          products:
            previous && previous.currency !== next.currency
              ? withoutPrices(store.products, next.code)
              : store.products,
          regions: {
            ...store.regions,
            countries: previous
              ? countries.map((it) => (it.code === next.code ? next : it))
              : [...countries, next],
            rates: { ...rates, [next.currency]: rate },
            defaultCountry: makeDefault ? next.code : defaultCountry,
          },
        }
      },
      {
        key: 'form',
        onSuccess: () => {
          setDirty(false)
          void navigate('/admin/countries')
        },
      },
    )
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)}>
      <PageHeader title={country ? countryName(country.code) : 'New country'}>
        {country && !isDefault && (
          <Button variant="secondary" onClick={() => setRemoving(true)}>
            <Trash2 className="size-4" aria-hidden />
            Remove
          </Button>
        )}
        <Button type="submit" loading={save.isSaving('form')}>
          Save country
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="Store">
          {!country && (
            <SelectField label="Country" name="code" required defaultValue="">
              <option value="">Choose a country</option>
              {COUNTRY_OPTIONS.filter(
                ({ code }) => !regions.countries.some((it) => it.code === code),
              ).map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </SelectField>
          )}
          <SelectField
            label="First language"
            name="language"
            defaultValue={country?.language ?? 'en'}
          >
            {regions.languages.map((code) => (
              <option key={code} value={code}>
                {LANGUAGES[code]}
              </option>
            ))}
          </SelectField>
          {isDefault ? (
            <p className="text-sm text-muted">
              This is the default country, so it is always open. To change that, make another
              country the default.
            </p>
          ) : (
            <>
              <Checkbox
                label="Open to shoppers"
                name="enabled"
                defaultChecked={country?.enabled ?? true}
              />
              <Checkbox label="Make this the default country" name="default" />
            </>
          )}
        </Panel>

        <Panel title="Currency">
          <SelectField
            label="Currency"
            name="currency"
            required
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            <option value="">Choose a currency</option>
            {CURRENCY_OPTIONS.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectField>
          {country && currency !== country.currency && ownPrices > 0 && (
            <p role="alert" className="text-sm font-bold">
              Saving removes the {country.currency} prices set for {ownPrices}{' '}
              {ownPrices === 1 ? 'product' : 'products'} here.
            </p>
          )}
          {currency && currency !== 'USD' && (
            <>
              <Field
                key={currency}
                label={`US$1 in ${currency}`}
                name="rate"
                type="number"
                min={0.000001}
                step="any"
                required
                defaultValue={regions.rates[currency]}
              />
              {sharing.length > 0 && (
                <p className="text-sm text-muted">
                  Also used by {sharing.map(({ code }) => countryName(code)).join(', ')}.
                </p>
              )}
            </>
          )}
          <Checkbox
            label="Round prices to whole amounts"
            name="wholePrices"
            defaultChecked={country?.wholePrices}
          />
        </Panel>

        <Panel title="Tax">
          <Field
            label="Tax name"
            name="taxName"
            placeholder="VAT"
            defaultValue={country?.tax.name}
          />
          <Field
            label="Rate (%)"
            name="taxRate"
            type="number"
            min={0}
            max={100}
            step="any"
            required
            defaultValue={country?.tax.rate ?? 0}
          />
          <Checkbox
            label="Show prices with tax included"
            name="taxIncluded"
            defaultChecked={country?.tax.included ?? true}
          />
          <p className="text-sm text-muted">
            One rate covers every product. Product prices are entered before tax.
          </p>
        </Panel>

        <Panel title="Delivery">
          <div className="grid grid-cols-2 gap-4">
            <Field
              label={`Fee ${currency && `(${currency})`}`}
              name="fee"
              type="number"
              min={0}
              step="any"
              required
              defaultValue={country?.shipping.fee ?? 0}
            />
            <Field
              label="Free over"
              name="freeOver"
              type="number"
              min={0}
              step="any"
              placeholder="Never"
              defaultValue={country?.shipping.freeOver ?? ''}
            />
            <Field
              label="Shortest (days)"
              name="minDays"
              type="number"
              min={0}
              step={1}
              required
              defaultValue={country?.shipping.minDays ?? 3}
            />
            <Field
              label="Longest (days)"
              name="maxDays"
              type="number"
              min={0}
              step={1}
              required
              defaultValue={country?.shipping.maxDays ?? 7}
            />
          </div>
        </Panel>
      </div>

      {removing && country && (
        <Dialog
          title={`Remove ${countryName(country.code)}?`}
          confirmLabel="Remove"
          pending={save.isSaving('delete')}
          onClose={() => setRemoving(false)}
          onConfirm={() => {
            const { code } = country
            save.mutate(
              (store) =>
                // Another tab may have made it the default since.
                store.regions.defaultCountry === code
                  ? store
                  : {
                      ...store,
                      products: withoutPrices(store.products, code).map((product) =>
                        product.unavailableIn?.includes(code)
                          ? {
                              ...product,
                              unavailableIn: product.unavailableIn.filter((it) => it !== code),
                            }
                          : product,
                      ),
                      regions: {
                        ...store.regions,
                        countries: store.regions.countries.filter((it) => it.code !== code),
                      },
                    },
              {
                key: 'delete',
                leave: () => {
                  setDirty(false)
                  return navigate('/admin/countries')
                },
                onSettled: () => setRemoving(false),
              },
            )
          }}
        >
          Its settings and product prices are deleted. To keep them, close the country instead by
          clearing “Open to shoppers”.
        </Dialog>
      )}
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}

export function CountryEditorPage() {
  const { code } = useParams()
  const { regions } = useStore()
  if (code === undefined) return <Editor key="new" />

  const country = regions.countries.find((it) => it.code === code)
  if (!country) {
    return (
      <Notice
        title="Country not found"
        action={<ButtonLink to="/admin/countries">All countries</ButtonLink>}
      >
        It may have been removed.
      </Notice>
    )
  }
  return <Editor key={code} country={country} />
}
