import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { ProductImage } from '@/components/ui/ProductImage'
import { salePrice } from '@/features/products/pricing'
import { searchProducts } from '@/features/store/catalog'
import type { StoreProduct } from '@/features/store/model'
import { formatPrice } from '@/lib/format'
import { Badge, PageHeader } from './components/controls'
import { Dialog } from './components/Dialog'
import { useSaveStore, useStore } from './store'

const PAGE_SIZE = 20
const control =
  'h-11 min-w-0 rounded-lg border border-line bg-white px-3.5 text-sm hover:border-muted max-sm:flex-1'

export function ProductsPage() {
  const { products, categories } = useStore()
  const save = useSaveStore()
  const [params, setParams] = useSearchParams()
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [discount, setDiscount] = useState('')

  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const status = params.get('status') ?? ''

  const found = searchProducts(products, q).filter(
    (product) =>
      (!category || product.category === category) && (!status || product.status === status),
  )
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(params.get('page'))) || 1))
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  // Only what the filters still show can be acted on, so nothing changes out of sight.
  const chosen = found.filter(({ id }) => selected.has(id)).map(({ id }) => id)
  const allShown = shown.length > 0 && shown.every(({ id }) => selected.has(id))

  const filter = (name: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(name, value)
        else current.delete(name)
        if (name !== 'page') current.delete('page')
        return current
      },
      { replace: name === 'q' },
    )

  const toggle = (ids: number[], on: boolean) =>
    setSelected((current) => {
      const next = new Set(current)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })

  const change = (key: string, update: Partial<StoreProduct>, onSuccess?: () => void) => {
    const ids = new Set(chosen)
    save.mutate(
      (store) => ({
        ...store,
        products: store.products.map((it) => (ids.has(it.id) ? { ...it, ...update } : it)),
      }),
      { key, onSuccess },
    )
  }

  return (
    <>
      <PageHeader title="Products">
        <ButtonLink to="/admin/products/new">
          <Plus className="size-4" aria-hidden />
          Add product
        </ButtonLink>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search by name, brand or SKU"
          value={q}
          onChange={(event) => filter('q', event.target.value)}
          className={`${control} min-w-56 flex-1 max-sm:basis-full`}
        />
        <select
          aria-label="Category"
          value={category}
          onChange={(event) => filter('category', event.target.value)}
          className={control}
        >
          <option value="">All categories</option>
          {categories.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => filter('status', event.target.value)}
          className={control}
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {chosen.length > 0 && (
        <div
          role="group"
          aria-label="Bulk actions"
          className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-brand-soft p-3 text-sm"
        >
          <span className="px-2 font-bold">{chosen.length} selected</span>
          <Button
            variant="secondary"
            loading={save.isSaving('active')}
            disabled={save.isPending}
            onClick={() => change('active', { status: 'active' })}
          >
            Make active
          </Button>
          <Button
            variant="secondary"
            loading={save.isSaving('draft')}
            disabled={save.isPending}
            onClick={() => change('draft', { status: 'draft' })}
          >
            Make draft
          </Button>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              change('discount', { discountPercentage: Number(discount) }, () => setDiscount(''))
            }}
          >
            <input
              type="number"
              aria-label="Discount percentage"
              placeholder="Discount %"
              required
              min={0}
              max={99}
              step={0.01}
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
              className={`${control} w-32`}
            />
            <Button
              type="submit"
              variant="secondary"
              loading={save.isSaving('discount')}
              disabled={save.isPending}
            >
              Set discount
            </Button>
          </form>
          <Button
            variant="secondary"
            disabled={save.isPending}
            onClick={() => setConfirming(true)}
          >
            Delete
          </Button>
        </div>
      )}

      <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="stacked w-full sm:min-w-3xl text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              <th className="w-12 p-3.5">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allShown}
                  onChange={(event) =>
                    toggle(
                      shown.map(({ id }) => id),
                      event.target.checked,
                    )
                  }
                  className="block size-4.5 accent-ink"
                />
              </th>
              {['Product', 'Category', 'Price', 'Stock', 'Status'].map((heading) => (
                <th key={heading} scope="col" className="p-3.5">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((product) => (
              <tr key={product.id} className="hover:bg-surface">
                <td className="p-3.5">
                  <input
                    type="checkbox"
                    aria-label={`Select ${product.title}`}
                    checked={selected.has(product.id)}
                    onChange={(event) => toggle([product.id], event.target.checked)}
                    className="block size-4.5 accent-brand"
                  />
                </td>
                <td className="p-3.5">
                  <div className="flex items-center gap-3">
                    <ProductImage
                      src={product.thumbnail}
                      alt=""
                      loading="lazy"
                      className="size-11 shrink-0 rounded-lg bg-surface"
                    />
                    <div>
                      <Link
                        to={`/admin/products/${product.id}`}
                        className="font-bold hover:text-brand hover:underline"
                      >
                        {product.title}
                      </Link>
                      <p className="text-xs text-muted">{product.sku}</p>
                    </div>
                  </div>
                </td>
                <td data-label="Category" className="p-3.5">
                  {categories.find(({ slug }) => slug === product.category)?.name}
                </td>
                <td data-label="Price" className="p-3.5">
                  <div>
                    {formatPrice(salePrice(product.price, product.discountPercentage))}
                    {product.discountPercentage > 0 && (
                      <span className="block text-xs text-muted">
                        {product.discountPercentage}% off {formatPrice(product.price)}
                      </span>
                    )}
                  </div>
                </td>
                <td data-label="Stock" className="p-3.5">{product.stock}</td>
                <td data-label="Status" className="p-3.5">
                  <Badge positive={product.status === 'active'}>
                    {product.status === 'active' ? 'Active' : 'Draft'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="p-10 text-center text-muted">No products match these filters.</p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 text-sm">
        <p aria-live="polite" className="text-muted">
          {found.length} {found.length === 1 ? 'product' : 'products'}, page {page} of {pages}
        </p>
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="max-sm:px-4"
            disabled={page === 1}
            onClick={() => filter('page', String(page - 1))}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            className="max-sm:px-4"
            disabled={page === pages}
            onClick={() => filter('page', String(page + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      {confirming && (
        <Dialog
          title={`Delete ${chosen.length} ${chosen.length === 1 ? 'product' : 'products'}?`}
          confirmLabel="Delete"
          pending={save.isSaving('delete')}
          onClose={() => setConfirming(false)}
          onConfirm={() => {
            const ids = new Set(chosen)
            save.mutate(
              (store) => ({
                ...store,
                products: store.products.filter(({ id }) => !ids.has(id)),
              }),
              {
                key: 'delete',
                onSuccess: () => setSelected(new Set()),
                onSettled: () => setConfirming(false),
              },
            )
          }}
        >
          This cannot be undone. To hide products and keep them, make them drafts instead.
        </Dialog>
      )}
    </>
  )
}
