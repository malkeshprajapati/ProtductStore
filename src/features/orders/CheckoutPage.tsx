import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Loading } from '@/components/ui/Skeleton'
import { failField } from '@/components/ui/failField'
import { FormError } from '@/features/auth/FormError'
import { problemKey } from '@/features/auth/problem'
import { profileQuery } from '@/features/profile/api'
import type { MessageKey } from '@/features/region/messages'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from '@/features/site/PageTitle'
import { useChangeStore } from '@/features/store/query'
import type { Account } from '@/lib/account'
import { usePricedCart } from './api'
import { clearCart } from './cart'
import { CartChangedError, CustomerBlockedError, placeOrder } from './changes'
import { CheckoutSkeleton } from './components/OrderSkeletons'
import { CartSummary } from './components/CartSummary'
import { PAYMENTS, type Payment } from './model'

const NO_POSTCODES = new Set(['AE', 'HK', 'QA'])

function CheckoutForm({ user }: { user: Account }) {
  const { t, key: region, name, country } = useRegion()
  const cart = usePricedCart()
  const change = useChangeStore()
  const navigate = useNavigate()
  const [error, setError] = useState<MessageKey>()

  // Only before ordering: an order changes the stock and empties the cart, and a refused one must
  // stay here to say why.
  if (change.isIdle && !cart.pending && !cart.failed && !cart.ready) {
    return <Navigate to="/cart" replace />
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (field: string) => String(data.get(field) ?? '').trim()
    const customer = { name: text('name'), email: text('email'), phone: text('phone') }
    const address = {
      line1: text('line1'),
      line2: text('line2'),
      city: text('city'),
      region: text('region'),
      postcode: text('postcode'),
    }
    // The browser accepts a field with only spaces in it.
    const empty = ['name', 'email', 'phone', 'line1', 'city'].find((field) => !text(field))
    if (empty) return failField(form, empty, t('invalid.missing'))
    setError(undefined)

    change.mutate(
      (store) =>
        placeOrder(store, {
          userId: user.id,
          region,
          lines: cart.lines.map(({ id, quantity }) => ({ id, quantity })),
          coupon: cart.coupon.applied ? cart.coupon.code : '',
          customer,
          address,
          payment: data.get('payment') as Payment,
          total: cart.totals.total,
        }),
      {
        onSuccess: ({ orders }) => {
          void navigate(`/orders/${orders[0]!.number}`, { replace: true, state: { placed: true } })
          clearCart()
        },
        onError: (problem) =>
          setError(
            problem instanceof CustomerBlockedError
              ? 'blocked'
              : problem instanceof CartChangedError
                ? 'cartChanged'
                : problemKey(problem),
          ),
      },
    )
  }

  const postcodeOptional = NO_POSTCODES.has(country.code)
  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="space-y-8">
        <p className="rounded-2xl bg-brand-soft p-4 text-sm font-bold">{t('demoCheckout')}</p>
        <fieldset className="space-y-5">
          <legend className="mb-4 text-lg font-bold">{t('contactDetails')}</legend>
          <Field
            label={t('fullName')}
            name="name"
            autoComplete="name"
            required
            defaultValue={user.name}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={t('email')}
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={user.email}
            />
            <Field
              label={t('phone')}
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              defaultValue={user.phone}
            />
          </div>
        </fieldset>
        <fieldset className="space-y-5">
          <legend className="mb-4 text-lg font-bold">
            {t('deliveryAddress', { country: name })}
          </legend>
          <p className="text-sm text-muted">{t('changeCountry')}</p>
          <Field label={t('addressLine1')} name="line1" autoComplete="address-line1" required />
          <Field label={t('addressLine2')} name="line2" autoComplete="address-line2" />
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label={t('city')} name="city" autoComplete="address-level2" required />
            <Field label={t('state')} name="region" autoComplete="address-level1" />
            <Field
              label={t(postcodeOptional ? 'postcodeOptional' : 'postcode')}
              name="postcode"
              autoComplete="postal-code"
              required={!postcodeOptional}
            />
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-4 text-lg font-bold">{t('payment')}</legend>
          <div className="space-y-3">
            {PAYMENTS.map((payment, index) => (
              <label
                key={payment}
                className="flex items-center gap-3 rounded-lg border border-line p-4 text-sm font-bold has-checked:border-brand has-checked:bg-brand-soft"
              >
                <input
                  type="radio"
                  name="payment"
                  value={payment}
                  defaultChecked={index === 0}
                  className="size-4.5 accent-brand"
                />
                {t(`payment.${payment}`)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <CartSummary cart={cart}>
        <ul className="space-y-2 text-sm">
          {cart.lines.map(({ id, product, quantity, problem }) => (
            <li key={id} className="flex justify-between gap-4">
              <span className="min-w-0">
                <bdi>{product?.title ?? `#${id}`}</bdi>
                {problem && (
                  <span className="block font-bold text-brand">
                    {t(`problem.${problem}`, { n: product?.stock ?? 0 })}
                  </span>
                )}
              </span>
              <span className="shrink-0 text-muted">× {quantity}</span>
            </li>
          ))}
        </ul>
        {error && <FormError>{t(error)}</FormError>}
        <Button
          type="submit"
          loading={change.isPending || change.isSuccess}
          disabled={cart.pending || !cart.ready}
          className="w-full"
        >
          {t('placeOrder')}
        </Button>
      </CartSummary>
    </form>
  )
}

export function CheckoutPage() {
  const { t } = useRegion()
  const { data: user, isError, refetch } = useQuery(profileQuery)

  return (
    <>
      <PageTitle>{t('checkout')}</PageTitle>
      <h1 className="mb-6 text-3xl font-bold">{t('checkout')}</h1>
      {user ? (
        <CheckoutForm user={user} />
      ) : isError ? (
        <Notice
          title={t('profileFailed')}
          action={<Button onClick={() => void refetch()}>{t('tryAgain')}</Button>}
        >
          {t('checkConnection')}
        </Notice>
      ) : (
        <Loading label={t('loadingProfile')}>
          <CheckoutSkeleton />
        </Loading>
      )}
    </>
  )
}
