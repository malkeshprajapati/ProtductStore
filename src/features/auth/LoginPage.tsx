import { useActionState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import type { MessageKey } from '@/features/region/messages'
import { useRegion } from '@/features/region/useRegion'
import { HAS_DEMO, IS_LOCAL_FIREBASE } from '@/lib/env'
import { logIn, logInToDemo } from '@/lib/firebase'
import { useSession } from '@/lib/session'
import { AuthLayout } from './AuthLayout'
import { FormError } from './FormError'
import { problemKey } from './problem'

interface FormState {
  email: string
  error?: MessageKey
}

async function submit(_previous: FormState, form: FormData): Promise<FormState> {
  // A test account's button, only offered with the local Firebase. See scripts/seed-local.mjs.
  const test = form.get('test')
  const email = test ? `${String(test)}@example.com` : String(form.get('email')).trim()
  const password = test ? 'testing123' : String(form.get('password'))

  const demo = form.has('demo')
  if (!demo && (!email || !password)) return { email, error: 'login.empty' }
  try {
    await (demo ? logInToDemo('store') : logIn(email, password, 'store'))
    return { email }
  } catch (error) {
    return { email, error: problemKey(error) }
  }
}

export function LoginPage() {
  const { t } = useRegion()
  const session = useSession()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [state, action, pending] = useActionState(submit, { email: '' })

  if (session) return <Navigate to={from} replace />

  return (
    <AuthLayout title={t('welcome')} help={t('welcomeHelp')}>
      <form action={action} noValidate className="space-y-5">
        <Field
          // Remounted per attempt: React resets the form after an action.
          key={state.email}
          label={t('email')}
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
        />
        <Field
          label={t('password')}
          name="password"
          type="password"
          autoComplete="current-password"
        />
        {state.error && <FormError>{t(state.error)}</FormError>}
        <Button type="submit" disabled={pending} className="w-full">
          {t(pending ? 'loggingIn' : 'logIn')}
        </Button>
        {HAS_DEMO && (
          <Button
            type="submit"
            name="demo"
            value="yes"
            variant="secondary"
            disabled={pending}
            className="w-full"
          >
            {t('tryDemo')}
          </Button>
        )}
        {IS_LOCAL_FIREBASE && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            Test accounts:
            {['shopper', 'owner'].map((name) => (
              <button
                key={name}
                type="submit"
                name="test"
                value={name}
                disabled={pending}
                className="h-9 rounded-full border border-line px-3 font-bold hover:border-brand hover:text-brand"
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </form>
      <p className="mt-6 flex flex-wrap justify-between gap-3 text-sm font-bold text-brand">
        <Link to="/register" state={location.state} className="hover:underline">
          {t('createAccount')}
        </Link>
        <Link to="/reset-password" className="hover:underline">
          {t('forgotPassword')}
        </Link>
      </p>
    </AuthLayout>
  )
}
