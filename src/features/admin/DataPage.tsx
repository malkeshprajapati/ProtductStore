import { Download, RotateCcw, Upload } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/features/auth/FormError'
import { withoutSamples, withSamples } from '@/features/orders/samples'
import { parseStore, type StoreData } from '@/features/store/model'
import { PageHeader, Panel, UploadButton } from './components/controls'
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
            Open an exported file. It replaces the catalogue, home page, countries, coupons, branding
            and pages for everyone. Orders, customers and the activity log stay as they are.
          </p>
          <UploadButton accept="application/json,.json" onFiles={([file]) => read(file!)}>
            <Upload className="size-4" aria-hidden />
            Import store
          </UploadButton>
          {error && <FormError>{error}</FormError>}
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
              loading={save.isSaving('samples')}
              onClick={() => save.mutate((latest) => withSamples(latest), { key: 'samples' })}
            >
              Add sample orders
            </Button>
          ) : (
            <Button
              variant="secondary"
              loading={save.isSaving('samples')}
              onClick={() => save.mutate((latest) => withoutSamples(latest), { key: 'samples' })}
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
          pending={save.isSaving('import')}
          onClose={() => setIncoming(undefined)}
          onConfirm={() => {
            save.mutate(replaceCatalogue(incoming), {
              key: 'import',
              onSettled: () => setIncoming(undefined),
            })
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
          pending={save.isSaving('reset')}
          onClose={() => setResetting(false)}
          onConfirm={() => {
            save.mutate(null, { key: 'reset', onSettled: () => setResetting(false) })
          }}
        >
          Shoppers see it at once. Your current catalogue, settings and coupons will be lost unless you
          export them first.
        </Dialog>
      )}
    </>
  )
}
