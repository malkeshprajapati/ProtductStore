import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { visibleProducts } from '@/features/store/catalog'
import { DEALS_LIMIT, HERO_LIMIT, TILE_LIMIT, type HomeContent } from '@/features/store/model'
import { Checkbox, PageHeader, Panel, TextArea } from './components/controls'
import { Picker } from './components/Picker'
import { UnsavedDialog } from './components/UnsavedDialog'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

export function HomeContentPage() {
  const store = useStore()
  const save = useSaveStore()
  const { blocker, setDirty } = useUnsavedGuard()
  const [home, setHome] = useState(store.home)

  /** Changes some settings of one section. */
  const edit = <K extends keyof HomeContent>(section: K, change: Partial<HomeContent[K]>) => {
    setHome((current) => ({ ...current, [section]: { ...current[section], ...change } }))
    setDirty(true)
  }

  const products = visibleProducts(store)
  const option = ({ id, title }: { id: number; title: string }) => ({ value: id, label: title })
  const stocked = new Set(products.map(({ category }) => category))

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate((latest) => ({ ...latest, home }), { onSuccess: () => setDirty(false) })
      }}
    >
      <PageHeader title="Home page">
        <Button type="submit" disabled={save.isPending}>
          Save home page
        </Button>
      </PageHeader>
      <div className="space-y-6">
        <Panel title="Announcement bar">
          <Checkbox
            label="Show at the top of every page"
            checked={home.announcement.enabled}
            onChange={(event) => edit('announcement', { enabled: event.target.checked })}
          />
          <Field
            label="Message"
            required={home.announcement.enabled}
            maxLength={140}
            value={home.announcement.text}
            onChange={(event) => edit('announcement', { text: event.target.value })}
          />
        </Panel>
        <Panel title="Main banner">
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
            options={products.map(option)}
            value={home.hero.productIds}
            onChange={(productIds) => edit('hero', { productIds })}
          />
        </Panel>
        <Panel title="Category tiles">
          <Checkbox
            label="Show category tiles"
            checked={home.categories.enabled}
            onChange={(event) => edit('categories', { enabled: event.target.checked })}
          />
          <Field
            label="Tiles heading"
            required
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
        <Panel title="Deals">
          <Checkbox
            label="Show deals"
            checked={home.deals.enabled}
            onChange={(event) => edit('deals', { enabled: event.target.checked })}
          />
          <Field
            label="Deals heading"
            required
            value={home.deals.title}
            onChange={(event) => edit('deals', { title: event.target.value })}
          />
          <Picker
            label="Deal products"
            max={DEALS_LIMIT}
            automatic="Showing the biggest discounts automatically. Only discounted products can be chosen."
            options={products
              .filter(({ discountPercentage }) => Math.round(discountPercentage) > 0)
              .map(option)}
            value={home.deals.productIds}
            onChange={(productIds) => edit('deals', { productIds })}
          />
        </Panel>
      </div>
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}
