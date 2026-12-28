import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { ProductImage } from '@/components/ui/ProductImage'
import { problemKey } from '@/features/auth/problem'
import { addReview } from '@/features/products/reviews'
import type { MessageKey } from '@/features/region/messages'
import { countryName, formatMoney } from '@/features/region/model'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from '@/features/site/PageTitle'
import type { StoreData } from '@/features/store/model'
import { useChangeStore } from '@/features/store/query'
import { toast } from '@/lib/toast'
import type { ShownOrder } from './api'
import { cancelOrder, requestReturn } from './changes'
import { OrdersFallback } from './components/OrdersFallback'
import { OrderSkeleton } from './components/OrderSkeletons'
import { ReviewForm } from './components/ReviewForm'
import { ReturnForm } from './components/ReturnForm'
import { TotalsList } from './components/TotalsList'
import { useMyOrders } from './useMyOrders'

const panel = 'rounded-2xl border border-line p-6'

function OrderView({ order }: { order: ShownOrder }) {
  const { t, date, number, language } = useRegion()
  const { mutate, isPending } = useChangeStore()
  /** Changes the order, and says how it went. */
  const change = (edit: (store: StoreData) => StoreData, done: MessageKey, after?: () => void) =>
    mutate(edit, {
      onSuccess: () => {
        toast({ kind: 'success', topic: 'order', title: t(done) })
        after?.()
      },
      onError: (error) =>
        toast({
          kind: 'error',
          topic: 'order',
          title: t('notDone'),
          text: t(problemKey(error)),
          onRetry: () => change(edit, done, after),
        }),
    })
  const justPlaced = (useLocation().state as { placed?: boolean } | null)?.placed
  const [asking, setAsking] = useState<'cancel' | 'return'>()
  const [reviewing, setReviewing] = useState<number>()
  const money = (amount: number) => formatMoney(amount, { ...order, code: order.country }, language)
  const { address, customer } = order

  return (
    <>
      {justPlaced && order.status === 'placed' && (
        <p
          role="status"
          className="mb-6 flex items-center gap-3 rounded-2xl bg-positive-soft p-5 font-bold"
        >
          <CircleCheck className="size-6 shrink-0 text-positive" aria-hidden />
          {t('orderThanks')}
        </p>
      )}
      <h1 className="text-3xl font-bold">{t('order', { number: String(order.number) })}</h1>
      <p className="mt-1 mb-6 text-muted">{t('placedOn', { date: date(order.placedAt) })}</p>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <section className={panel}>
            <h2 className="mb-4 text-lg font-bold">{t('progress')}</h2>
            <ol className="space-y-3 text-sm">
              {order.history.map(({ status, at }) => (
                <li key={status} className="flex items-center gap-3">
                  <span aria-hidden className="size-2.5 rounded-full bg-brand" />
                  <span className="font-bold">{t(`status.${status}`)}</span>
                  <time dateTime={at} className="text-muted">
                    {date(at)}
                  </time>
                </li>
              ))}
            </ol>
            {order.tracking && (
              <p className="mt-4 text-sm">{t('tracking', { code: order.tracking })}</p>
            )}
            {order.status === 'placed' &&
              (asking === 'cancel' ? (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <p className="w-full text-sm font-bold">{t('cancelConfirm')}</p>
                  <Button
                    loading={isPending}
                    onClick={() =>
                      change(
                        (store) => cancelOrder(store, order.number, ['placed']),
                        'orderCancelled',
                      )
                    }
                  >
                    {t('cancelOrder')}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => setAsking(undefined)}
                  >
                    {t('keepOrder')}
                  </Button>
                </div>
              ) : (
                <Button variant="secondary" className="mt-5" onClick={() => setAsking('cancel')}>
                  {t('cancelOrder')}
                </Button>
              ))}
          </section>

          <section className={panel}>
            <h2 className="mb-4 text-lg font-bold">{t('items')}</h2>
            <ul className="divide-y divide-line">
              {order.lines.map((line) => (
                <li key={line.productId} className="flex flex-wrap items-center gap-4 py-3 text-sm">
                  <ProductImage
                    src={line.thumbnail}
                    alt=""
                    className="size-14 shrink-0 rounded-lg bg-surface p-1"
                  />
                  <Link
                    to={`/list/${line.productId}`}
                    className="min-w-0 flex-1 font-bold hover:text-brand"
                  >
                    <bdi>{line.title}</bdi>
                  </Link>
                  <span className="text-muted">× {number(line.quantity)}</span>
                  <span className="font-bold">{money(line.price * line.quantity)}</span>
                  {order.status === 'delivered' && line.review && line.review !== 'open' && (
                    <p className="w-full text-muted">{t(`review.${line.review}`)}</p>
                  )}
                  {order.status === 'delivered' &&
                    line.review === 'open' &&
                    (reviewing === line.productId ? (
                      <ReviewForm
                        title={line.title}
                        pending={isPending}
                        onCancel={() => setReviewing(undefined)}
                        onSubmit={(rating, comment) =>
                          change(
                            (store) =>
                              addReview(store, line.productId, {
                                rating,
                                comment,
                                reviewerName: customer.name,
                                userId: order.userId,
                              }),
                            'reviewSent',
                            () => setReviewing(undefined),
                          )
                        }
                      />
                    ) : (
                      <button
                        type="button"
                        aria-label={`${t('writeReview')}: ${line.title}`}
                        onClick={() => setReviewing(line.productId)}
                        className="w-full text-start font-bold text-brand hover:underline"
                      >
                        {t('writeReview')}
                      </button>
                    ))}
                </li>
              ))}
            </ul>
          </section>

          {order.status === 'delivered' && (
            <section className={panel}>
              <h2 className="mb-4 text-lg font-bold">{t('return')}</h2>
              {order.return ? (
                <div className="space-y-2 text-sm">
                  <p className="font-bold">{t(`return.${order.return.status}`)}</p>
                  {order.return.status !== 'rejected' && (
                    <p>{t('refundAmount', { amount: money(order.return.refund) })}</p>
                  )}
                </div>
              ) : asking === 'return' ? (
                <ReturnForm
                  order={order}
                  pending={isPending}
                  onSubmit={(lines, reason) =>
                    change((store) => requestReturn(store, order.number, lines, reason), 'returnSent')
                  }
                />
              ) : (
                <Button variant="secondary" onClick={() => setAsking('return')}>
                  {t('returnItems')}
                </Button>
              )}
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className={panel}>
            <h2 className="mb-4 text-lg font-bold">{t('summary')}</h2>
            <TotalsList totals={order} terms={order} />
            <p className="mt-4 text-sm text-muted">{t(`payment.${order.payment}`)}</p>
          </section>
          <section className={`${panel} text-sm`}>
            <h2 className="mb-4 text-lg font-bold">{t('delivery')}</h2>
            <address className="space-y-1 not-italic">
              {[
                customer.name,
                address.line1,
                address.line2,
                [address.city, address.region, address.postcode].filter(Boolean).join(', '),
                countryName(order.country, language),
              ]
                .filter(Boolean)
                .map((line, index) => (
                  <p key={index}>
                    <bdi>{line}</bdi>
                  </p>
                ))}
            </address>
          </section>
        </div>
      </div>
    </>
  )
}

export function OrderPage() {
  const { number } = useParams()
  const { t } = useRegion()
  const { orders, refreshing, failed, retry } = useMyOrders()
  const order = orders?.find((it) => String(it.number) === number)
  // An order just placed is not in the list from before.
  if (!orders || (!order && refreshing)) {
    return (
      <OrdersFallback failed={failed} retry={retry}>
        <OrderSkeleton />
      </OrdersFallback>
    )
  }
  if (!order) {
    return (
      <Notice
        title={t('orderNotFound')}
        action={<ButtonLink to="/orders">{t('orders')}</ButtonLink>}
      >
        {t('ordersEmptyHelp')}
      </Notice>
    )
  }
  return (
    <>
      <PageTitle>{t('order', { number: String(order.number) })}</PageTitle>
      <OrderView key={order.number} order={order} />
    </>
  )
}
