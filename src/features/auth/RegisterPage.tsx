import { useActionState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import type { MessageKey } from '@/features/region/messages'
import { useRegion } from '@/features/region/useRegion'
import { MIN_PASSWORD } from '@/lib/account'
import { register } from '@/lib/firebase'
import { useSession } from '@/lib/session'
import { AuthLayout } from './AuthLayout'
import { FormError } from './FormError'
import { problemKey } from './problem'

interface FormState {
  name: string
  email: string
  error?: MessageKey
}

async function submit(_previous: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get('name')).trim()
  const email = String(form.get('email')).trim()
  const password = String(form.get('password'))

  if (!name || !email || !password) return { name, email, error: 'fillAll' }
  if (password.length < MIN_PASSWORD) return { name, email, error: 'account.weak' }
  try {
    await register(name, email, password)
    return { name, email }
  } catch (error) {
    return { name, email, error: problemKey(error) }
  }
}

export function RegisterPage() {
  const { t } = useRegion()
  const session = useSession()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [state, action, pending] = useActionState(submit, { name: '', email: '' })

  if (session) return <Navigate to={from} replace />

  return (
    <AuthLayout title={t('createAccount')} help={t('createAccountHelp')}>
      <form action={action} noValidate className="space-y-5">
        <Field
          key={`name-${state.name}`}
          label={t('fullName')}
          name="name"
          autoComplete="name"
          maxLength={100}
          defaultValue={state.name}
        />
        <Field
          key={`email-${state.email}`}
          label={t('email')}
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
        />
        <Field
          label={t('newPassword', { n: MIN_PASSWORD })}
          name="password"
          type="password"
          autoComplete="new-password"
        />
        {state.error && <FormError>{t(state.error, { n: MIN_PASSWORD })}</FormError>}
        <Button type="submit" disabled={pending} className="w-full">
          {t(pending ? 'creatingAccount' : 'createAccount')}
        </Button>
      </form>
      <p className="mt-6 text-sm font-bold text-brand">
        <Link to="/login" state={location.state} className="hover:underline">
          {t('haveAccount')}
        </Link>
      </p>
    </AuthLayout>
  )
}
