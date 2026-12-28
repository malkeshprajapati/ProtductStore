import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { failField } from '@/components/ui/failField'
import { FormError } from '@/features/auth/FormError'
import {
  ADDED_SECTIONS,
  hasItems,
  isBuiltIn,
  newSection,
  PICTURES_LIMIT,
  ROW_LIMIT,
  rowProducts,
  SECTION_NAMES,
  sectionsOf,
  SECTIONS_LIMIT,
  withSections,
  type HomeSection,
  type Source,
} from '@/features/home/model'
import { direction, LANGUAGES, TRANSLATED } from '@/features/region/model'
import { completeLink, isPicture, isSafeLink } from '@/features/site/model'
import { visibleProducts } from '@/features/store/catalog'
import {
  DEALS_LIMIT,
  HERO_LIMIT,
  TILE_LIMIT,
  type HomeContent,
  type StoreData,
} from '@/features/store/model'
import { Checkbox, PageHeader, Panel, SelectField, TextArea } from './components/controls'
import { Dialog } from './components/Dialog'
import { ItemsEditor } from './components/ItemsEditor'
import { Picker } from './components/Picker'
import { UnsavedDialog } from './components/UnsavedDialog'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const SOURCE_NAMES: Record<Source, string> = {
  newest: 'Newest first',
  rating: 'Best rated first',
  discount: 'Biggest discount first',
  price: 'Cheapest first',
  chosen: 'The ones I choose',
}

const productOption = ({ id, title }: { id: number; title: string }) => ({
  value: id,
  label: title,
})

type EditHome = <K extends 'hero' | 'categories' | 'deals'>(
  section: K,
  change: Partial<HomeContent[K]>,
) => void

/** The settings of a section that every store has. */
function BuiltInFields({
  type,
  home,
  edit,
}: {
  type: HomeSection['type']
  home: HomeContent
  edit: EditHome
}) {
  const store = useStore()
  const products = visibleProducts(store)

  if (type === 'hero') {
    return (
      <Panel title="Content">
        <Field
          label="Heading"
          required
          maxLength={80}
          value={home.hero.title}
          onChange={(event) => edit('hero', { title: event.target.value })}
        />
        <TextArea
          label="Text"
          required
          rows={2}
          maxLength={200}
          value={home.hero.text}
          onChange={(event) => edit('hero', { text: event.target.value })}
        />
        <Checkbox
          label="Add “with savings of up to…” from the biggest discount"
          checked={home.hero.showSavings}
          onChange={(event) => edit('hero', { showSavings: event.target.checked })}
        />
        <Picker
          label="Banner products"
          max={HERO_LIMIT}
          automatic="Showing the best-rated products automatically."
          options={products.map(productOption)}
          value={home.hero.productIds}
          onChange={(productIds) => edit('hero', { productIds })}
        />
      </Panel>
    )
  }
  if (type === 'categories') {
    const stocked = new Set(products.map(({ category }) => category))
    return (
      <Panel title="Content">
        <Field
          label="Heading"
          required
          maxLength={60}
          value={home.categories.title}
          onChange={(event) => edit('categories', { title: event.target.value })}
        />
        <Picker
          label="Featured categories"
          max={TILE_LIMIT}
          automatic="Showing leading categories automatically."
          options={store.categories
            .filter(({ slug }) => stocked.has(slug))
            .map(({ slug, name }) => ({ value: slug, label: name }))}
          value={home.categories.slugs}
          onChange={(slugs) => edit('categories', { slugs })}
        />
      </Panel>
    )
  }
  return (
    <Panel title="Content">
      <Field
        label="Heading"
        required
        maxLength={60}
        value={home.deals.title}
        onChange={(event) => edit('deals', { title: event.target.value })}
      />
      <Picker
        label="Deal products"
        max={DEALS_LIMIT}
        automatic="Showing the biggest discounts automatically. Only discounted products can be chosen."
        options={products
          .filter(({ discountPercentage }) => Math.round(discountPercentage) > 0)
          .map(productOption)}
        value={home.deals.productIds}
        onChange={(productIds) => edit('deals', { productIds })}
      />
    </Panel>
  )
}

/** Which products a row shows. */
function RowFields({
  section,
  edit,
}: {
  section: HomeSection
  edit: (change: Partial<HomeSection>) => void
}) {
  const store = useStore()
  const products = visibleProducts(store)
  const { source, category, maxPrice, productIds } = section
  const shown = rowProducts(section, products)

  return (
    <Panel title="Products">
      <SelectField
        label="Show"
        value={source}
        onChange={(event) => edit({ source: event.target.value as Source })}
      >
        {(Object.keys(SOURCE_NAMES) as Source[]).map((value) => (
          <option key={value} value={value}>
            {SOURCE_NAMES[value]}
          </option>
        ))}
      </SelectField>
      {source === 'chosen' ? (
        <Picker
          label="Products"
          max={ROW_LIMIT}
          automatic="The row is left out of the store until you choose a product."
          options={products.map(productOption)}
          value={productIds}
          onChange={(ids) => edit({ productIds: ids })}
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="From"
              value={category}
              onChange={(event) => edit({ category: event.target.value })}
            >
              <option value="">Every category</option>
              {store.categories.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </SelectField>
            <Field
              label="Highest price (US$, optional)"
              type="number"
              min={0.01}
              step={0.01}
              value={maxPrice ?? ''}
              onChange={(event) => {
                const { valueAsNumber } = event.target
                edit({ maxPrice: Number.isFinite(valueAsNumber) ? valueAsNumber : null })
              }}
            />
          </div>
          <p className="text-sm text-muted">
            {shown.length > 0
              ? `Now showing: ${shown.map(({ title }) => title).join(', ')}.`
              : 'No product fits, so the row is left out of the store.'}{' '}
            The price is after the discount and before tax.
          </p>
        </>
      )}
    </Panel>
  )
}

/** `saved` is the section being edited; without it the form adds `start`. */
function Editor({ saved, start }: { saved?: HomeSection; start: HomeSection }) {
  const store = useStore()
  const save = useSaveStore()
  const navigate = useNavigate()
  const { blocker, setDirty } = useUnsavedGuard()
  const [section, setSection] = useState(start)
  const [home, setHome] = useState(store.home)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const { id, type } = section
  const full = !saved && sectionsOf(store.home).length >= SECTIONS_LIMIT

  const edit = (change: Partial<HomeSection>) => {
    setSection((current) => ({ ...current, ...change }))
    setDirty(true)
    setError('')
  }
  const editHome: EditHome = (part, change) => {
    setHome((current) => ({ ...current, [part]: { ...current[part], ...change } }))
    setDirty(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const next: HomeSection = {
      ...section,
      title: section.title.trim(),
      items: section.items.map((it) => ({
        ...it,
        title: it.title.trim(),
        text: it.text.trim(),
        button: it.button.trim(),
        link: completeLink(it.link.trim()),
      })),
    }
    if (next.startsOn && next.endsOn && next.endsOn < next.startsOn) {
      return failField(form, 'endsOn', 'The last day is before the first.')
    }
    if (type === 'products' && !next.title) return failField(form, 'title', 'Enter a heading.')
    if (hasItems(type) && next.items.length === 0) {
      return setError('Add at least one, or delete the section.')
    }
    for (const it of next.items) {
      if (!it.title) return failField(form, `${it.id}.title`, 'Enter a heading.')
      if (it.link && !isSafeLink(it.link)) {
        return failField(
          form,
          `${it.id}.address`,
          'Enter a full address, such as https://example.com.',
        )
      }
      if (it.button && !it.link) {
        return failField(form, `${it.id}.to`, 'Choose where the button leads, or clear its words.')
      }
      if (!isPicture(it.image)) {
        return failField(form, `${it.id}.image`, 'Enter a full address that starts with https://.')
      }
    }
    const pictures = [...sectionsOf(store.home).filter((it) => it.id !== id), next]
      .flatMap(({ items }) => items)
      .reduce((sum, { image }) => sum + image.length, 0)
    if (pictures > PICTURES_LIMIT) {
      return setError(
        'The home page’s pictures are too large together. Remove one, or use the address of a picture that is already online.',
      )
    }

    save.mutate(
      (latest: StoreData) => {
        const all = withSections(latest.home, (sections) =>
          sections.some((it) => it.id === id)
            ? sections.map((it) => (it.id === id ? next : it))
            : // Large banners belong at the top. The rest can be moved from the end.
              type === 'slides'
              ? [next, ...sections]
              : [...sections, next],
        )
        if (!isBuiltIn(type)) return { ...latest, home: all }
        const enabled = type === 'hero' ? {} : { enabled: next.visible }
        return { ...latest, home: { ...all, [type]: { ...home[type], ...enabled } } }
      },
      {
        key: 'form',
        onSuccess: () => {
          setDirty(false)
          void navigate('/admin/home')
        },
      },
    )
  }

  return (
    <form onSubmit={submit}>
      <PageHeader title={saved ? SECTION_NAMES[type] : `Add ${SECTION_NAMES[type].toLowerCase()}`}>
        {saved && !isBuiltIn(type) && (
          <Button variant="secondary" onClick={() => setDeleting(true)}>
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Button>
        )}
        <Button type="submit" loading={save.isSaving('form')} disabled={full}>
          Save section
        </Button>
      </PageHeader>
      <div className="space-y-6">
        {full && (
          <FormError>{`The home page can have ${SECTIONS_LIMIT} sections. Delete one first.`}</FormError>
        )}
        {error && <FormError>{error}</FormError>}
        <Panel title="When it is shown">
          <Checkbox
            label="Show in the store"
            checked={section.visible}
            onChange={(event) => edit({ visible: event.target.checked })}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="First day (optional)"
              name="startsOn"
              type="date"
              value={section.startsOn}
              onChange={(event) => edit({ startsOn: event.target.value })}
            />
            <Field
              label="Last day (optional)"
              name="endsOn"
              type="date"
              value={section.endsOn}
              onChange={(event) => edit({ endsOn: event.target.value })}
            />
          </div>
          <p className="text-sm text-muted">
            Days start at midnight where the shopper is. Without dates it is always shown.
          </p>
        </Panel>
        {isBuiltIn(type) ? (
          <>
            <BuiltInFields type={type} home={home} edit={editHome} />
            <p className="text-sm text-muted">
              Its Arabic and Hindi texts are under{' '}
              <Link to="/admin/translations" className="text-brand underline">
                Translations
              </Link>
              .
            </p>
          </>
        ) : (
          type !== 'slides' && (
            <Panel title="Heading">
              <Field
                label={type === 'products' ? 'Heading' : 'Heading (optional)'}
                name="title"
                required={type === 'products'}
                maxLength={60}
                placeholder={type === 'products' ? 'New arrivals' : undefined}
                value={section.title}
                onChange={(event) => edit({ title: event.target.value })}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                {TRANSLATED.map((language) => (
                  <Field
                    key={language}
                    label={`In ${LANGUAGES[language]}`}
                    maxLength={60}
                    lang={language}
                    dir={direction(language)}
                    placeholder={section.title}
                    value={section.titleTranslations[language] ?? ''}
                    onChange={(event) =>
                      edit({
                        titleTranslations: {
                          ...section.titleTranslations,
                          [language]: event.target.value,
                        },
                      })
                    }
                  />
                ))}
              </div>
            </Panel>
          )
        )}
        {type === 'products' && <RowFields section={section} edit={edit} />}
        {hasItems(type) && (
          <ItemsEditor type={type} items={section.items} onChange={(items) => edit({ items })} />
        )}
      </div>
      {deleting && (
        <Dialog
          title={`Delete ${SECTION_NAMES[type].toLowerCase()}?`}
          confirmLabel="Delete"
          pending={save.isSaving('delete')}
          onClose={() => setDeleting(false)}
          onConfirm={() =>
            save.mutate(
              (latest) => ({
                ...latest,
                home: withSections(latest.home, (all) => all.filter((it) => it.id !== id)),
              }),
              {
                key: 'delete',
                leave: () => {
                  setDirty(false)
                  return navigate('/admin/home')
                },
                onSettled: () => setDeleting(false),
              },
            )
          }
        >
          Its words and pictures are lost. To take it out of the store for now, hide it instead.
        </Dialog>
      )}
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}

function NewSection({ type }: { type: (typeof ADDED_SECTIONS)[number] }) {
  const [start] = useState(() => newSection(type))
  return <Editor start={start} />
}

export function HomeSectionPage() {
  const { id } = useParams()
  const wanted = useSearchParams()[0].get('type')
  const { home } = useStore()
  const type = ADDED_SECTIONS.find((it) => it === wanted)
  if (id === undefined && type) return <NewSection key={type} type={type} />

  const section = sectionsOf(home).find((it) => it.id === id)
  return section ? (
    <Editor key={id} saved={section} start={section} />
  ) : (
    <Notice
      title="Section not found"
      action={<ButtonLink to="/admin/home">Home page sections</ButtonLink>}
    >
      It may have been deleted.
    </Notice>
  )
}
