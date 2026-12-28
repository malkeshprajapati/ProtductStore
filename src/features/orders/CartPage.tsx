import { X } from 'lucide-react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { ProductImage } from '@/components/ui/ProductImage'
import { Loading } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from '@/features/site/PageTitle'
import { useSession } from '@/lib/session'
import { usePricedCart } from './api'
import { setCoupon, setQuantity } from './cart'
import { CartSummary } from './components/CartSummary'
import { CartSkeleton } from './components/OrderSkeletons'
import { QuantityInput } from './components/QuantityInput'
import { minimumSpend } from './pricing'

export function CartPage() {
  const { t, money, name, country, regions } = useRegion()
  const cart = usePricedCart()
  const signedIn = useSession() !== null
  const { lines, coupon } = cart

  if (lines.length === 0) {
    return (
      <>
        <PageTitle>{t('cart')}</PageTitle>
        <Notice title={t('cartEmpty')} action={<ButtonLink to="/">{t('browse')}</ButtonLink>}>
          {t('cartEmptyHelp')}
        </Notice>
      </>
    )
  }
  if (cart.failed) {
    return (
      <Notice
        title={t('productsFailed')}
        action={<Button onClick={cart.retry}>{t('tryAgain')}</Button>}
      >
        {t('checkConnection')}
      </Notice>
    )
  }

  return (
    <>
      <PageTitle>{t('cart')}</PageTitle>
      <h1 className="mb-6 text-3xl font-bold">{t('cart')}</h1>
      {cart.pending ? (
        <Loading label={t('loadingProducts')}>
          <CartSkeleton count={lines.length} />
        </Loading>
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <ul className="divide-y divide-line border-y border-line">
            {lines.map(({ id, quantity, product, problem, price }) => {
              const title = product?.title ?? `#${id}`
              return (
                <li key={id} className="flex gap-4 py-5 sm:gap-6">
                  <ProductImage
                    src={product?.thumbnail}
                    alt=""
                    className="size-20 shrink-0 rounded-xl bg-surface p-2 sm:size-28"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      {product ? (
                        <Link to={`/list/${id}`} className="font-bold hover:text-brand">
                          <bdi>{title}</bdi>
                        </Link>
                      ) : (
                        <span className="font-bold">{title}</span>
                      )}
                      <button
                        type="button"
                        aria-label={t('removeItem', { title })}
                        onClick={() => setQuantity(id, 0)}
                        className="-m-2 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
                      >
                        <X className="size-4.5" aria-hidden />
                      </button>
                    </div>
                    {product && (
                      <>
                        <p className="mt-1 text-sm text-muted">
                          {t('each', { amount: money(price) })}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          {problem !== 'soldOut' && (
                            <QuantityInput
                              label={t('quantityOf', { title })}
                              value={quantity}
                              min={1}
                              max={product.stock}
                              onChange={(next) => setQuantity(id, next)}
                            />
                          )}
                          <span className="font-bold">{money(price * quantity)}</span>
                        </div>
                      </>
                    )}
                    {problem && (
                      <p role="alert" className="mt-3 text-sm font-bold text-brand">
                        {t(`problem.${problem}`, { n: product?.stock ?? 0 })}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          <CartSummary cart={cart}>
            <form
              className="flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                const code = String(new FormData(event.currentTarget).get('coupon'))
                setCoupon(code.trim().toUpperCase())
              }}
            >
              <div className="min-w-0 flex-1">
                <Field
                  key={coupon.code}
                  label={t('couponCode')}
                  name="coupon"
                  autoComplete="off"
                  autoCapitalize="characters"
                  defaultValue={coupon.code}
                />
              </div>
              <Button type="submit" variant="secondary" className="h-12">
                {t('apply')}
              </Button>
            </form>
            <div role="status" className="text-sm font-bold empty:hidden">
              {coupon.applied && t('couponApplied', { code: coupon.code })}
              {coupon.problem &&
                t(`coupon.${coupon.problem}`, {
                  country: name,
                  amount: coupon.value ? money(minimumSpend(coupon.value, country, regions)) : '',
                })}
            </div>
            {cart.ready ? (
              <ButtonLink to="/checkout" className="w-full">
                {t('checkout')}
              </ButtonLink>
            ) : (
              <Button disabled className="w-full">
                {t('checkout')}
              </Button>
            )}
            {!signedIn && <p className="text-center text-sm text-muted">{t('checkoutLogIn')}</p>}
          </CartSummary>
        </div>
      )}
    </>
  )
}
