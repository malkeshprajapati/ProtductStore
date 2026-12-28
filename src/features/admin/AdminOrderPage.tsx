import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import {
  advanceOrder,
  cancelOrder,
  decideReturn,
  NEXT_STATUS,
  refundReturn,
} from '@/features/orders/changes'
import type { Order } from '@/features/orders/model'
import { countryName } from '@/features/region/model'
import { Badge, Checkbox, PageHeader, Panel } from './components/controls'
import { Dialog } from './components/Dialog'
import { formatTime, orderMoney, STATUS_LABELS } from './orders'
import { useSaveStore, useStore } from './store'

const ACTIONS = { packed: 'Mark as packed', shipped: 'Mark as shipped', delivered: 'Mark as delivered' }

function ReturnPanel({ order }: { order: Order }) {
  const save = useSaveStore()
  const [restock, setRestock] = useState(true)
  const returned = order.return
  if (!returned) return null

  return (
    <Panel title="Return">
      <div className="space-y-2 text-sm">
        <Badge positive={returned.status === 'refunded'}>
          {returned.status.charAt(0).toUpperCase() + returned.status.slice(1)}
        </Badge>
        <p className="pt-2">“{returned.reason}”</p>
        <ul>
          {returned.lines.map(({ productId, quantity }) => (
            <li key={productId}>
              {quantity} × {order.lines.find((line) => line.productId === productId)?.title}
            </li>
          ))}
        </ul>
        <p className="font-bold">Refund: {orderMoney(order, returned.refund)}</p>
      </div>
      {returned.status === 'requested' && (
        <div className="flex flex-wrap gap-3">
          <Button
            loading={save.isSaving('approve')}
            disabled={save.isSaving('reject')}
            onClick={() =>
              save.mutate((store) => decideReturn(store, order.number, 'approved'), { key: 'approve' })
            }
          >
            Approve return
          </Button>
          <Button
            variant="secondary"
            loading={save.isSaving('reject')}
            disabled={save.isSaving('approve')}
            onClick={() =>
              save.mutate((store) => decideReturn(store, order.number, 'rejected'), { key: 'reject' })
            }
          >
            Decline return
          </Button>
        </div>
      )}
      {returned.status === 'approved' && (
        <>
          <Checkbox
            label="Put the items back in stock"
            checked={restock}
            onChange={(event) => setRestock(event.target.checked)}
          />
          <Button
            loading={save.isSaving('refund')}
            onClick={() =>
              save.mutate((store) => refundReturn(store, order.number, restock), { key: 'refund' })
            }
          >
            Items received, mark as refunded
          </Button>
        </>
      )}
    </Panel>
  )
}

function OrderEditor({ order }: { order: Order }) {
  const save = useSaveStore()
  const [tracking, setTracking] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const next = NEXT_STATUS[order.status]
  const { customer, address } = order
  const totals: [string, number][] = [
    ['Subtotal', order.subtotal],
    ...(order.discount > 0
      ? [[`Discount (${order.coupon})`, -order.discount] as [string, number]]
      : []),
    ['Delivery', order.shipping],
    [`${order.taxName} ${order.taxRate}%${order.taxIncluded ? ', included' : ''}`, order.tax],
  ]

  return (
    <>
      <PageHeader title={`Order ${order.number}`}>
        {(order.status === 'placed' || order.status === 'packed') && (
          <Button variant="secondary" onClick={() => setCancelling(true)}>
            Cancel order
          </Button>
        )}
      </PageHeader>
      {order.sample && (
        <p className="mb-6 rounded-2xl bg-brand-soft p-4 text-sm font-bold">
          A sample order, invented for demonstration. It does not affect stock.
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Progress">
            <ol className="space-y-2 text-sm">
              {order.history.map(({ status, at }) => (
                <li key={status}>
                  <span className="font-bold">{STATUS_LABELS[status]}</span>{' '}
                  <span className="text-muted">{formatTime(at)}</span>
                </li>
              ))}
            </ol>
            {order.tracking && <p className="text-sm">Tracking number: {order.tracking}</p>}
            {next && next in ACTIONS && (
              <form
                className="flex flex-wrap items-end gap-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  save.mutate((store) => advanceOrder(store, order.number, next, tracking.trim()), {
                    key: 'form',
                  })
                }}
              >
                {next === 'shipped' && (
                  <div className="min-w-56 flex-1">
                    <Field
                      label="Tracking number (optional)"
                      value={tracking}
                      onChange={(event) => setTracking(event.target.value)}
                    />
                  </div>
                )}
                <Button type="submit" loading={save.isSaving('form')}>
                  {ACTIONS[next as keyof typeof ACTIONS]}
                </Button>
              </form>
            )}
          </Panel>
          <ReturnPanel order={order} />
          <Panel title="Items">
            <ul className="divide-y divide-line text-sm">
              {order.lines.map(({ productId, title, sku, quantity, price }) => (
                <li key={productId} className="flex justify-between gap-4 py-3">
                  <div>
                    <p className="font-bold">{title}</p>
                    <p className="text-muted">
                      {sku} · {quantity} × {orderMoney(order, price)}
                    </p>
                  </div>
                  <span>{orderMoney(order, price * quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line pt-4 text-sm">
              {totals.map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd>{orderMoney(order, amount)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 text-lg font-bold">
                <dt>Total</dt>
                <dd>{orderMoney(order, order.total)}</dd>
              </div>
            </dl>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Customer">
            <div className="space-y-1 text-sm break-words">
              <Link
                to={`/admin/customers/${order.userId}`}
                className="font-bold hover:text-brand hover:underline"
              >
                {customer.name}
              </Link>
              <p>{customer.email}</p>
              <p>{customer.phone}</p>
            </div>
          </Panel>
          <Panel title="Deliver to">
            <address className="space-y-1 text-sm not-italic">
              {[
                address.line1,
                address.line2,
                [address.city, address.region, address.postcode].filter(Boolean).join(', '),
                countryName(order.country),
              ]
                .filter(Boolean)
                .map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
            </address>
          </Panel>
          <Panel title="Payment">
            <p className="text-sm">
              {order.payment === 'card' ? 'Card' : 'Cash on delivery'} (simulated). No money was
              taken, so none is returned.
            </p>
          </Panel>
        </div>
      </div>
      {cancelling && (
        <Dialog
          title={`Cancel order ${order.number}?`}
          confirmLabel="Cancel order"
          pending={save.isSaving('cancel')}
          onClose={() => setCancelling(false)}
          onConfirm={() => {
            save.mutate((store) => cancelOrder(store, order.number, ['placed', 'packed']), {
              key: 'cancel',
              onSettled: () => setCancelling(false),
            })
          }}
        >
          Its items go back in stock. This cannot be undone.
        </Dialog>
      )}
    </>
  )
}

export function AdminOrderPage() {
  const { number } = useParams()
  const order = useStore().orders.find((it) => String(it.number) === number)
  return order ? (
    <OrderEditor key={order.number} order={order} />
  ) : (
    <Notice
      title="Order not found"
      action={<ButtonLink to="/admin/orders">All orders</ButtonLink>}
    >
      It may be in another browser, or the store may have been reset.
    </Notice>
  )
}
