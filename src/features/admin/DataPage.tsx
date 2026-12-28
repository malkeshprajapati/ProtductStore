import { Download, RotateCcw, Upload } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { withoutSamples, withSamples } from '@/features/orders/samples'
import { parseStore, type StoreData } from '@/features/store/model'
import { PageHeader, Panel } from './components/controls'
import { Dialog } from './components/Dialog'
import { replaceCatalogue, useSaveStore, useStore } from './store'

function download(store: StoreData) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(store)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `store-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  // Give the browser time to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function DataPage() {
  const store = useStore()
  const save = useSaveStore()
  const samples = store.orders.filter(({ sample }) => sample).length
  const [error, setError] = useState('')
  const [incoming, setIncoming] = useState<StoreData>()
  const [resetting, setResetting] = useState(false)

  async function read(file: File) {
    setError('')
    try {
      setIncoming(parseStore(await file.text()))
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The file could not be read.')
    }
  }

  return (
    <>
      <PageHeader title="Data" />
      <div className="space-y-6">
        <Panel title="Export">
          <p className="text-sm text-muted">
            Download the whole store as one file: catalogue, settings, orders and coupons. Orders include
            customers’ names and addresses, so keep the file private. Keep a copy: there is no other
            backup.
          </p>
          <Button onClick={() => download(store)}>
            <Download className="size-4" aria-hidden />
            Export store
          </Button>
        </Panel>
        <Panel title="Import">
          <p className="text-sm text-muted">
            Open an exported file. It replaces the catalogue, home page, countries and coupons for
            everyone. Orders, customers and the activity log stay as they are.
          </p>
          <label className="inline-flex h-11 w-fit cursor-pointer items-center gap-2 rounded-full border border-line px-6 text-sm font-bold transition-colors focus-within:outline-2 focus-within:outline-brand hover:border-brand hover:text-brand">
            <Upload className="size-4" aria-hidden />
            Import store
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void read(file)
                event.target.value = ''
              }}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-bold">
              {error}
            </p>
          )}
        </Panel>
        <Panel title="Sample orders">
          <p className="text-sm text-muted">
            Fill the order, customer and sales pages with about 240 invented orders, to show how
            they look. They are labelled as samples, take no stock, and never mix with real order
            numbers.
          </p>
          {samples === 0 ? (
            <Button
              variant="secondary"
              disabled={save.isPending}
              onClick={() => save.mutate((latest) => withSamples(latest))}
            >
              Add sample orders
            </Button>
          ) : (
            <Button
              variant="secondary"
              disabled={save.isPending}
              onClick={() => save.mutate((latest) => withoutSamples(latest))}
            >
              Remove {samples} sample orders
            </Button>
          )}
        </Panel>
        <Panel title="Reset">
          <p className="text-sm text-muted">
            Go back to the original catalogue, home page and countries, without coupons. Orders,
            customers and the activity log stay as they are.
          </p>
          <Button variant="secondary" onClick={() => setResetting(true)}>
            <RotateCcw className="size-4" aria-hidden />
            Reset store
          </Button>
        </Panel>
      </div>

      {incoming && (
        <Dialog
          title="Replace the catalogue?"
          confirmLabel="Replace"
          onClose={() => setIncoming(undefined)}
          onConfirm={() => {
            save.mutate(replaceCatalogue(incoming))
            setIncoming(undefined)
          }}
        >
          The file has {incoming.products.length} products and {incoming.categories.length}{' '}
          categories. Shoppers see them at once. Your current catalogue, settings and coupons will be
          lost unless you export them first.
        </Dialog>
      )}
      {resetting && (
        <Dialog
          title="Go back to the original catalogue?"
          confirmLabel="Reset"
          onClose={() => setResetting(false)}
          onConfirm={() => {
            save.mutate(null)
            setResetting(false)
          }}
        >
          Shoppers see it at once. Your current catalogue, settings and coupons will be lost unless you
          export them first.
        </Dialog>
      )}
    </>
  )
}
