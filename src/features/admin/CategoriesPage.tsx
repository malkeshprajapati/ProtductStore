import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { failField } from '@/components/ui/failField'
import { slugify, type StoreCategory } from '@/features/store/model'
import { Checkbox, IconButton, PageHeader, Panel, SelectField } from './components/controls'
import { Dialog } from './components/Dialog'
import { useSaveStore, useStore } from './store'

export function CategoriesPage() {
  const { products, categories } = useStore()
  const save = useSaveStore()
  const [name, setName] = useState('')
  const [deleting, setDeleting] = useState<StoreCategory>()
  const [target, setTarget] = useState('')

  const count = (slug: string) => products.filter(({ category }) => category === slug).length
  const others = categories.filter(({ slug }) => slug !== deleting?.slug)
  const orphans = deleting ? count(deleting.slug) : 0

  const update = (
    slug: string,
    change: Partial<StoreCategory>,
    options?: Parameters<typeof save.mutate>[1],
  ) =>
    save.mutate(
      (store) => ({
        ...store,
        categories: store.categories.map((it) => (it.slug === slug ? { ...it, ...change } : it)),
      }),
      options,
    )

  const move = (slug: string, by: number) =>
    save.mutate(
      (store) => {
        const next = [...store.categories]
        const from = next.findIndex((it) => it.slug === slug)
        const to = from + by
        if (from === -1 || to < 0 || to >= next.length) return store
        next.splice(to, 0, ...next.splice(from, 1))
        return { ...store, categories: next }
      },
      { key: `move ${slug} ${by}` },
    )

  function add(form: HTMLFormElement) {
    const slug = slugify(name)
    if (!slug) return failField(form, 'name', 'Enter a name with letters or numbers.')
    if (categories.some((it) => it.slug === slug)) {
      return failField(form, 'name', 'There is already a category like this. Choose another name.')
    }
    save.mutate(
      (store) =>
        store.categories.some((it) => it.slug === slug)
          ? store
          : {
              ...store,
              categories: [...store.categories, { slug, name: name.trim(), visible: true }],
            },
      { key: 'add', onSuccess: () => setName('') },
    )
  }

  return (
    <>
      <PageHeader title="Categories" />
      <div className="space-y-6">
        <Panel title="Add a category">
          <form
            className="flex flex-wrap items-start gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              add(event.currentTarget)
            }}
          >
            <div className="min-w-56 flex-1">
              <Field
                label="Name"
                name="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <Button type="submit" loading={save.isSaving('add')} className="sm:mt-7">
              Add category
            </Button>
          </form>
        </Panel>
        <Panel title="Store order">
          <p className="text-sm text-muted">
            Categories appear in this order in the store menu. Hiding one also hides its products.
          </p>
          <ul className="divide-y divide-line">
            {categories.map((category, index) => (
              <li key={category.slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <input
                  key={category.name}
                  aria-label={`Name of ${category.name}`}
                  defaultValue={category.name}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur()
                  }}
                  onBlur={({ currentTarget: input }) => {
                    const next = input.value.trim()
                    if (!next) input.value = category.name
                    else if (next !== category.name) {
                      update(
                        category.slug,
                        { name: next },
                        { onError: () => (input.value = category.name) },
                      )
                    }
                  }}
                  className="h-10 min-w-40 flex-1 rounded-lg border border-line px-3 text-sm font-bold hover:border-muted"
                />
                <Link
                  to={`/admin/products?category=${encodeURIComponent(category.slug)}`}
                  className="w-24 text-sm text-muted hover:text-brand hover:underline"
                >
                  {count(category.slug)} products
                </Link>
                <Checkbox
                  label="Visible"
                  aria-label={`Show ${category.name} in the store`}
                  // Shows what was chosen while it is being saved.
                  checked={category.visible !== save.isSaving(`show ${category.slug}`)}
                  disabled={save.isSaving(`show ${category.slug}`)}
                  onChange={(event) =>
                    update(
                      category.slug,
                      { visible: event.target.checked },
                      { key: `show ${category.slug}` },
                    )
                  }
                />
                <div className="flex max-sm:-mr-2.5 max-sm:ml-auto">
                  <IconButton
                    label={`Move ${category.name} up`}
                    disabled={index === 0}
                    loading={save.isSaving(`move ${category.slug} -1`)}
                    onClick={() => move(category.slug, -1)}
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton
                    label={`Move ${category.name} down`}
                    disabled={index === categories.length - 1}
                    loading={save.isSaving(`move ${category.slug} 1`)}
                    onClick={() => move(category.slug, 1)}
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton
                    label={`Delete ${category.name}`}
                    disabled={categories.length === 1}
                    onClick={() => {
                      setDeleting(category)
                      setTarget(categories.find(({ slug }) => slug !== category.slug)?.slug ?? '')
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {deleting && (
        <Dialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete category"
          pending={save.isSaving('delete')}
          onClose={() => setDeleting(undefined)}
          onConfirm={() => {
            const { slug } = deleting
            save.mutate(
              (store) => ({
                ...store,
                categories: store.categories.filter((it) => it.slug !== slug),
                products: store.products.map((it) =>
                  it.category === slug ? { ...it, category: target } : it,
                ),
              }),
              { key: 'delete', onSettled: () => setDeleting(undefined) },
            )
          }}
        >
          {orphans === 0 ? (
            'It has no products. This cannot be undone.'
          ) : (
            <SelectField
              label={`Move its ${orphans} ${orphans === 1 ? 'product' : 'products'} to`}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            >
              {others.map(({ slug, name: label }) => (
                <option key={slug} value={slug}>
                  {label}
                </option>
              ))}
            </SelectField>
          )}
        </Dialog>
      )}
    </>
  )
}
