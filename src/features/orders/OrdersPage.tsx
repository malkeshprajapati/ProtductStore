import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { ProductImage } from '@/components/ui/ProductImage'
import { formatMoney } from '@/features/region/model'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from '@/features/site/PageTitle'
import { OrdersFallback } from './components/OrdersFallback'
import { OrderListSkeleton } from './components/OrderSkeletons'
import { useMyOrders } from './useMyOrders'

export function OrdersPage() {
  const { t, date, language } = useRegion()
  const { orders, failed, retry } = useMyOrders()

  return (
    <>
      <PageTitle>{t('orders')}</PageTitle>
      <h1 className="mb-6 text-3xl font-bold">{t('orders')}</h1>
      {!orders ? (
        <OrdersFallback failed={failed} retry={retry}>
          <OrderListSkeleton />
        </OrdersFallback>
      ) : orders.length === 0 ? (
        <Notice title={t('ordersEmpty')} action={<ButtonLink to="/">{t('browse')}</ButtonLink>}>
          {t('ordersEmptyHelp')}
        </Notice>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li
              key={order.number}
              className="relative flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl border border-line p-5 transition-colors hover:border-brand"
            >
              <div className="min-w-40 flex-1">
                <h2 className="font-bold">
                  <Link
                    to={`/orders/${order.number}`}
                    className="after:absolute after:inset-0 after:rounded-2xl"
                  >
                    {t('order', { number: String(order.number) })}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {t('placedOn', { date: date(order.placedAt) })}
                </p>
              </div>
              <div className="flex gap-2">
                {order.lines.slice(0, 4).map(({ productId, thumbnail }) => (
                  <ProductImage
                    key={productId}
                    src={thumbnail}
                    alt=""
                    className="size-12 rounded-lg bg-surface p-1"
                  />
                ))}
              </div>
              <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold">
                {t(`status.${order.status}`)}
              </span>
              <span className="font-bold">
                {formatMoney(order.total, { ...order, code: order.country }, language)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
