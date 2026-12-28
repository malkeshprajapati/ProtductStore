import { Link, useSearchParams } from 'react-router'
import { availability, LOW_STOCK, type StoreProduct } from '@/features/store/model'
import { Badge, PageHeader } from './components/controls'
import { useSaveStore, useStore } from './store'

const LEVELS: Record<string, { label: string; test: (stock: number) => boolean }> = {
  all: { label: 'All', test: () => true },
  out: { label: 'Out of stock', test: (stock) => stock <= 0 },
  low: { label: `Low (${LOW_STOCK} or fewer)`, test: (stock) => stock > 0 && stock <= LOW_STOCK },
}

function StockInput({
  product,
  onSave,
}: {
  product: StoreProduct
  /** `undo` puts the old number back. */
  onSave: (stock: number, undo: () => void) => void
}) {
  return (
    <input
      // Remounts to show a value saved elsewhere.
      key={product.stock}
      type="number"
      min={0}
      step={1}
      required
      aria-label={`Stock of ${product.title}`}
      defaultValue={product.stock}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={({ currentTarget: input }) => {
        if (!input.checkValidity()) input.value = String(product.stock)
        else if (input.valueAsNumber !== product.stock) {
          onSave(input.valueAsNumber, () => (input.value = String(product.stock)))
        }
      }}
      className="h-10 w-28 rounded-lg border border-line px-3 hover:border-muted"
    />
  )
}

export function InventoryPage() {
  const { products } = useStore()
  const save = useSaveStore()
  const [params, setParams] = useSearchParams()
  const requested = params.get('level') ?? 'all'
  const level = Object.hasOwn(LEVELS, requested) ? requested : 'all'
  const shown = products
    .filter(({ stock }) => LEVELS[level]!.test(stock))
    .toSorted((a, b) => a.stock - b.stock || a.id - b.id)

  return (
    <>
      <PageHeader title="Inventory" />
      <div role="group" aria-label="Stock level" className="mb-4 flex flex-wrap gap-2">
        {Object.entries(LEVELS).map(([key, { label, test }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === level}
            onClick={() => setParams(key === 'all' ? {} : { level: key })}
            className={`h-10 rounded-full border px-4 text-sm font-bold transition-colors ${
              key === level
                ? 'border-brand bg-brand text-white'
                : 'border-line bg-white hover:border-brand hover:text-brand'
            }`}
          >
            {label}: {products.filter(({ stock }) => test(stock)).length}
          </button>
        ))}
      </div>
      <p className="mb-4 text-sm text-muted">
        Lowest stock first. A new quantity is saved when you press Enter or leave the box.
      </p>
      <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="stacked w-full sm:min-w-2xl text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              {['Product', 'SKU', 'Availability', 'In stock'].map((heading) => (
                <th key={heading} scope="col" className="p-3.5">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((product) => (
              <tr key={product.id}>
                <td className="p-3.5">
                  <Link
                    to={`/admin/products/${product.id}`}
                    className="font-bold hover:text-brand hover:underline"
                  >
                    {product.title}
                  </Link>
                </td>
                <td data-label="SKU" className="p-3.5 text-muted">{product.sku}</td>
                <td data-label="Availability" className="p-3.5">
                  <Badge positive={product.stock > LOW_STOCK}>{availability(product.stock)}</Badge>
                </td>
                <td data-label="In stock" className="p-3.5">
                  <StockInput
                    product={product}
                    onSave={(stock, undo) =>
                      save.mutate(
                        (store) => ({
                          ...store,
                          products: store.products.map((it) =>
                            it.id === product.id ? { ...it, stock } : it,
                          ),
                        }),
                        { onError: undo },
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="p-10 text-center text-muted">No products at this stock level.</p>
        )}
      </div>
    </>
  )
}
