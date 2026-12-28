import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import {
  eraseCustomer,
  listCustomers,
  updateCustomer,
  type CustomerSummary,
} from '@/features/orders/customers'
import { formatPrice } from '@/lib/format'
import { Badge, PageHeader, Panel, TextArea } from './components/controls'
import { Dialog } from './components/Dialog'
import { UnsavedDialog } from './components/UnsavedDialog'
import { formatTime, orderMoney, STATUS_LABELS } from './orders'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

function CustomerView({ customer }: { customer: CustomerSummary }) {
  const { id, name, email, phone, orders, spent, blocked, note } = customer
  const save = useSaveStore()
  const { blocker, setDirty } = useUnsavedGuard()
  const [erasing, setErasing] = useState(false)

  return (
    <>
      <PageHeader title={name}>
        <Button
          variant="secondary"
          loading={save.isSaving('block')}
          onClick={() =>
            save.mutate((store) => updateCustomer(store, id, { blocked: !blocked }), { key: 'block' })
          }
        >
          {blocked ? 'Allow orders again' : 'Block new orders'}
        </Button>
        <Button variant="secondary" onClick={() => setErasing(true)}>
          Erase personal details
        </Button>
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Orders">
          <ul className="divide-y divide-line text-sm">
            {orders.map((order) => (
              <li key={order.number} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <Link
                  to={`/admin/orders/${order.number}`}
                  className="font-bold hover:text-brand hover:underline"
                >
                  {order.number}
                </Link>
                <span className="mr-auto text-muted">{formatTime(order.placedAt)}</span>
                <Badge positive={order.status === 'delivered'}>{STATUS_LABELS[order.status]}</Badge>
                <span className="w-28 text-right max-sm:w-full max-sm:text-left">{orderMoney(order, order.total)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-6">
          <Panel title="Details">
            <div className="space-y-1 text-sm break-words">
              {email && <p>{email}</p>}
              {phone && <p>{phone}</p>}
              <p>
                {orders.length} {orders.length === 1 ? 'order' : 'orders'}, {formatPrice(spent)}{' '}
                spent
              </p>
              {blocked && <p className="font-bold">Blocked from ordering</p>}
            </div>
          </Panel>
          <Panel title="Private note">
            <form
              key={note}
              className="space-y-4"
              onChange={() => setDirty(true)}
              onSubmit={(event) => {
                event.preventDefault()
                const text = String(new FormData(event.currentTarget).get('note')).trim()
                save.mutate((store) => updateCustomer(store, id, { note: text }), {
                  key: 'form',
                  onSuccess: () => setDirty(false),
                })
              }}
            >
              <TextArea label="Only you see this" name="note" defaultValue={note} />
              <Button type="submit" loading={save.isSaving('form')}>
                Save note
              </Button>
            </form>
          </Panel>
        </div>
      </div>
      {erasing && (
        <Dialog
          title={`Erase ${name}’s details?`}
          confirmLabel="Erase"
          pending={save.isSaving('erase')}
          onClose={() => setErasing(false)}
          onConfirm={() => {
            save.mutate((store) => eraseCustomer(store, id), {
              key: 'erase',
              onSettled: () => setErasing(false),
            })
          }}
        >
          Removes the name, contact details, addresses and your note from this store. Orders keep
          their items and amounts. This cannot be undone, and does not change files you have
          already exported. Their login stays, with the name and phone they gave it.
        </Dialog>
      )}
      <UnsavedDialog blocker={blocker} />
    </>
  )
}

export function CustomerPage() {
  const { id } = useParams()
  const customer = listCustomers(useStore()).find((it) => it.id === id)
  return customer ? (
    <CustomerView key={id} customer={customer} />
  ) : (
    <Notice
      title="Customer not found"
      action={<ButtonLink to="/admin/customers">All customers</ButtonLink>}
    >
      Customers are listed once they have ordered.
    </Notice>
  )
}
