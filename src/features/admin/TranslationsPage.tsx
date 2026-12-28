import { useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { builtInName, builtInText, homeText } from '@/features/region/localize'
import { direction, LANGUAGES, TRANSLATED } from '@/features/region/model'
import type { HomeText } from '@/features/store/model'
import { Checkbox, PageHeader, Panel, SelectField } from './components/controls'
import { UnsavedDialog } from './components/UnsavedDialog'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const HOME_FIELDS: { field: keyof HomeText; label: string }[] = [
  { field: 'announcement', label: 'Announcement' },
  { field: 'heroTitle', label: 'Banner heading' },
  { field: 'heroText', label: 'Banner text' },
  { field: 'tilesTitle', label: 'Category tiles heading' },
  { field: 'dealsTitle', label: 'Deals heading' },
]

export function TranslationsPage() {
  const store = useStore()
  const save = useSaveStore()
  const { blocker, setDirty } = useUnsavedGuard()
  const [params, setParams] = useSearchParams()
  const language = TRANSLATED.find((it) => it === params.get('language')) ?? TRANSLATED[0]
  const name = LANGUAGES[language]

  const english = homeText(store.home)
  const translated = store.products.filter((it) => it.translations?.[language]?.title).length
  const offered = store.regions.languages.includes(language)

  return (
    <>
      <PageHeader title="Translations" />
      <div className="space-y-6">
        <Panel title="Language">
          <SelectField
            label="Translate into"
            value={language}
            onChange={(event) => setParams({ language: event.target.value })}
          >
            {TRANSLATED.map((code) => (
              <option key={code} value={code}>
                {LANGUAGES[code]}
              </option>
            ))}
          </SelectField>
          <Checkbox
            label={`Offer ${name} in the store`}
            // Shows what was chosen while it is being saved.
            checked={offered !== save.isSaving('offer')}
            disabled={save.isSaving('offer')}
            onChange={() =>
              save.mutate(
                ({ regions, ...rest }) => ({
                  ...rest,
                  regions: {
                    ...regions,
                    languages: offered
                      ? regions.languages.filter((it) => it !== language)
                      : [...new Set([...regions.languages, language])],
                  },
                }),
                { key: 'offer' },
              )
            }
          />
          <p className="text-sm text-muted">
            Buttons, labels and messages are already translated. {translated} of{' '}
            {store.products.length} products have a name in {name}; add names and descriptions on
            each product’s page, and the texts of added home page sections on theirs. Anything left empty here shows the text in grey.
          </p>
        </Panel>

        <form
          key={language}
          className="space-y-6"
          onChange={() => setDirty(true)}
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const text = (key: string) => String(data.get(key) ?? '').trim()
            save.mutate(
              (latest) => ({
                ...latest,
                homeTranslations: {
                  ...latest.homeTranslations,
                  [language]: Object.fromEntries(
                    HOME_FIELDS.map(({ field }) => [field, text(`home.${field}`)]),
                  ),
                },
                categories: latest.categories.map((category) =>
                  data.has(`category.${category.slug}`)
                    ? {
                        ...category,
                        translations: {
                          ...category.translations,
                          [language]: text(`category.${category.slug}`),
                        },
                      }
                    : category,
                ),
              }),
              { key: 'form', onSuccess: () => setDirty(false) },
            )
          }}
        >
          <Panel title="Home page">
            {HOME_FIELDS.map(({ field, label }) => (
              <Field
                key={field}
                label={english[field] ? `${label}: “${english[field]}”` : label}
                name={`home.${field}`}
                dir={direction(language)}
                lang={language}
                placeholder={builtInText(store.home, field, language) ?? english[field]}
                defaultValue={store.homeTranslations[language]?.[field]}
              />
            ))}
          </Panel>
          <Panel title="Categories">
            <div className="grid gap-5 sm:grid-cols-2">
              {store.categories.map(({ slug, name: original, translations }) => (
                <Field
                  key={slug}
                  label={original}
                  name={`category.${slug}`}
                  dir={direction(language)}
                  lang={language}
                  placeholder={builtInName(slug, original, language) ?? original}
                  defaultValue={translations?.[language]}
                />
              ))}
            </div>
          </Panel>
          <Button type="submit" loading={save.isSaving('form')}>
            Save translations
          </Button>
        </form>
      </div>
      <UnsavedDialog blocker={blocker} />
    </>
  )
}
