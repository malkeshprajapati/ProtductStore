import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Avatar } from '@/components/ui/Avatar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { problemKey } from '@/features/auth/problem'
import { useRegion } from '@/features/region/useRegion'
import type { Account } from '@/lib/account'
import { saveAccount, sendConfirmation, sendPasswordReset } from '@/lib/firebase'
import { profileQuery } from './api'

function Profile({ account }: { account: Account }) {
  const { t } = useRegion()
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: saveAccount,
    onSuccess: (_, saved) => client.setQueryData(profileQuery.queryKey, saved),
  })
  const confirm = useMutation({ mutationFn: sendConfirmation })
  const reset = useMutation({ mutationFn: () => sendPasswordReset(account.email) })
  const error = save.error ?? confirm.error ?? reset.error

  return (
    <>
      <header className="mb-8 flex items-center gap-5 rounded-3xl bg-linear-120 from-ink to-brand p-6 text-white sm:p-10">
        <Avatar name={account.name} className="size-20 text-3xl sm:size-24" />
        <div className="min-w-0">
          <h1 className="text-3xl font-bold break-words sm:text-4xl">
            <bdi>{account.name}</bdi>
          </h1>
          <p className="mt-1 break-words text-white/80">
            <bdi>{account.email}</bdi>
          </p>
          <ButtonLink to="/orders" variant="inverse" className="mt-4">
            {t('orders')}
          </ButtonLink>
        </div>
      </header>

      {!account.verified && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-soft p-5 text-sm">
          <p className="font-bold" role="status">
            {t(confirm.isSuccess ? 'confirmationSent' : 'notConfirmed')}
          </p>
          {!confirm.isSuccess && (
            <Button
              variant="secondary"
              disabled={confirm.isPending}
              onClick={() => confirm.mutate()}
            >
              {t('sendConfirmation')}
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-line p-6">
          <h2 className="mb-5 text-lg font-bold">{t('contactDetails')}</h2>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              const name = String(data.get('name')).trim()
              const phone = String(data.get('phone')).trim()
              if (name) save.mutate({ ...account, name, phone })
            }}
          >
            <Field
              label={t('fullName')}
              name="name"
              autoComplete="name"
              required
              maxLength={100}
              defaultValue={account.name}
            />
            <Field
              label={t('phone')}
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={40}
              defaultValue={account.phone}
            />
            <div className="flex items-center gap-4">
              <Button type="submit" disabled={save.isPending}>
                {t('save')}
              </Button>
              {save.isSuccess && (
                <p role="status" className="text-sm text-muted">
                  {t('saved')}
                </p>
              )}
            </div>
          </form>
        </section>
        <section className="rounded-2xl border border-line p-6">
          <h2 className="mb-2 text-lg font-bold">{t('password')}</h2>
          <p role="status" className="mb-5 text-sm text-muted">
            {reset.isSuccess ? t('resetSent', { email: account.email }) : t('changePasswordHelp')}
          </p>
          {!reset.isSuccess && (
            <Button variant="secondary" disabled={reset.isPending} onClick={() => reset.mutate()}>
              {t('sendLink')}
            </Button>
          )}
        </section>
      </div>
      {error && (
        <p role="alert" className="mt-6 text-sm font-bold">
          {t(problemKey(error))}
        </p>
      )}
    </>
  )
}

export function ProfilePage() {
  const { t } = useRegion()
  const { data: account, isError, refetch } = useQuery(profileQuery)

  return (
    <>
      <title>{`${t('profile')} · Store`}</title>
      {account ? (
        <Profile account={account} />
      ) : isError ? (
        <Notice
          title={t('profileFailed')}
          action={<Button onClick={() => void refetch()}>{t('tryAgain')}</Button>}
        >
          {t('checkConnection')}
        </Notice>
      ) : (
        <div role="status" aria-label={t('loadingProfile')} className="space-y-6">
          <Skeleton className="h-44 rounded-3xl" />
          <Skeleton className="h-72" />
        </div>
      )}
    </>
  )
}
