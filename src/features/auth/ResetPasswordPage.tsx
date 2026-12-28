import { useActionState } from 'react'
import { Link } from 'react-router'
import { Field } from '@/components/ui/Field'
import type { MessageKey } from '@/features/region/messages'
import { useRegion } from '@/features/region/useRegion'
import { sendPasswordReset } from '@/lib/firebase'
import { AuthLayout } from './AuthLayout'
import { FormError } from './FormError'
import { problemKey } from './problem'
import { SubmitButton } from './SubmitButton'

interface FormState {
  email: string
  sent?: boolean
  error?: MessageKey
}

async function submit(_previous: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email')).trim()
  if (!email) return { email, error: 'account.invalid' }
  try {
    await sendPasswordReset(email)
    return { email, sent: true }
  } catch (error) {
    return { email, error: problemKey(error) }
  }
}

export function ResetPasswordPage() {
  const { t } = useRegion()
  const [state, action] = useActionState(submit, { email: '' })

  return (
    <AuthLayout title={t('resetPassword')} help={t('resetPasswordHelp')}>
      {state.sent ? (
        <p role="status" className="rounded-lg bg-brand-soft p-4 text-sm font-bold">
          {t('resetSent', { email: state.email })}
        </p>
      ) : (
        <form action={action} className="space-y-5">
          <Field
            key={state.email}
            label={t('email')}
            name="email"
            required
            type="email"
            autoComplete="username"
            defaultValue={state.email}
          />
          {state.error && <FormError>{t(state.error)}</FormError>}
          <SubmitButton>{t('sendLink')}</SubmitButton>
        </form>
      )}
      <p className="mt-6 text-sm font-bold text-brand">
        <Link to="/login" className="hover:underline">
          {t('backToLogin')}
        </Link>
      </p>
    </AuthLayout>
  )
}
