import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { profileQuery } from '@/features/profile/api'
import { saveAccount, sendConfirmation, sendPasswordReset } from '@/lib/firebase'
import { toast } from '@/lib/toast'
import { explainAccountProblem } from './accountProblem'
import { Badge, PageHeader, Panel } from './components/controls'
import { UnsavedDialog } from './components/UnsavedDialog'
import { useUnsavedGuard } from './useUnsavedGuard'

export function AdminProfilePage() {
  const { data: account } = useSuspenseQuery(profileQuery)
  const client = useQueryClient()
  const { blocker, setDirty } = useUnsavedGuard()

  const failed = (title: string) => (error: Error) =>
    toast({ kind: 'error', topic: 'profile', title, text: explainAccountProblem(error) })
  const save = useMutation({
    mutationFn: saveAccount,
    onSuccess: (_, saved) => {
      setDirty(false)
      client.setQueryData(profileQuery.queryKey, saved)
      toast({ kind: 'success', topic: 'profile', title: 'Profile saved' })
    },
    onError: failed('Not saved'),
  })
  const confirm = useMutation({ mutationFn: sendConfirmation, onError: failed('Not sent') })
  const reset = useMutation({
    mutationFn: () => sendPasswordReset(account.email),
    onError: failed('Not sent'),
  })

  return (
    <>
      <PageHeader title="Your profile" />
      <section
        aria-label="Account"
        className="mb-6 flex items-center gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6"
      >
        <Avatar name={account.name} className="size-16 text-2xl" />
        <div className="min-w-0">
          <p className="text-lg font-bold break-words">{account.name}</p>
          <p className="mb-2 text-sm break-words text-muted">{account.email}</p>
          <Badge>Store owner</Badge>
        </div>
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Your details">
          <form
            className="space-y-5"
            onChange={() => setDirty(true)}
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              const name = String(data.get('name')).trim()
              const phone = String(data.get('phone')).trim()
              if (name) save.mutate({ ...account, name, phone })
            }}
          >
            <Field
              label="Full name"
              name="name"
              autoComplete="name"
              required
              pattern=".*\S.*"
              maxLength={100}
              defaultValue={account.name}
            />
            <Field
              label="Phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={40}
              defaultValue={account.phone}
            />
            <Button type="submit" loading={save.isPending}>
              Save profile
            </Button>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Password">
            <p role="status" className="text-sm text-muted">
              {reset.isSuccess
                ? `A link is on its way to ${account.email}. Check your spam folder too.`
                : 'We email you a link to choose a new one.'}
            </p>
            {!reset.isSuccess && (
              <Button variant="secondary" loading={reset.isPending} onClick={() => reset.mutate()}>
                Email me a link
              </Button>
            )}
          </Panel>
          {!account.verified && (
            <Panel title="Confirm your email">
              <p role="status" className="text-sm text-muted">
                {confirm.isSuccess
                  ? 'Sent. Open the link in the email, then reload this page.'
                  : 'Your email address is not confirmed yet.'}
              </p>
              {!confirm.isSuccess && (
                <Button
                  variant="secondary"
                  loading={confirm.isPending}
                  onClick={() => confirm.mutate()}
                >
                  Send confirmation email
                </Button>
              )}
            </Panel>
          )}
        </div>
      </div>
      <UnsavedDialog blocker={blocker} />
    </>
  )
}
