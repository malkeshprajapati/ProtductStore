import { ShoppingBag } from 'lucide-react'
import { useActionState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { FormError } from '@/features/auth/FormError'
import { AccountError, type AccountProblem } from '@/lib/account'
import { HAS_DEMO, IS_LOCAL_FIREBASE, STORE_URL } from '@/lib/env'
import { logIn, logInToDemo } from '@/lib/firebase'
import { useSession } from '@/lib/session'

const PROBLEMS: Partial<Record<AccountProblem, string>> = {
  rejected: 'Incorrect email or password.',
  notOwner: 'This account is for the store, not the admin panel.',
  busy: 'Too many attempts. Wait a few minutes and try again.',
}

interface FormState {
  email: string
  error?: string
}

async function submit(_previous: FormState, form: FormData): Promise<FormState> {
  // Only offered with the local Firebase. See scripts/seed-local.mjs.
  const test = form.has('test')
  const email = test ? 'owner@example.com' : String(form.get('email')).trim()
  const password = test ? 'testing123' : String(form.get('password'))

  const demo = form.has('demo')
  if (!demo && (!email || !password)) return { email, error: 'Enter your email and password.' }
  try {
    await (demo ? logInToDemo('admin') : logIn(email, password, 'admin'))
    return { email }
  } catch (error) {
    const problem = error instanceof AccountError ? error.problem : 'offline'
    return {
      email,
      error: PROBLEMS[problem] ?? 'The server could not be reached. Check your connection.',
    }
  }
}

export function AdminLoginPage() {
  const session = useSession()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/admin'
  const [state, action, pending] = useActionState(submit, { email: '' })

  if (session) return <Navigate to={from} replace />

  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-4 py-12">
      <title>Admin log in · Store</title>
      <div className="w-full max-w-md rounded-3xl bg-white p-8 sm:p-10">
        <p className="mb-8 flex items-center gap-2 text-xl font-bold text-brand">
          <ShoppingBag className="size-6" aria-hidden />
          Store admin
        </p>
        <h1 className="text-3xl font-bold">Admin log in</h1>
        <p className="mt-2 mb-8 text-muted">For the store’s owner only.</p>
        <form action={action} noValidate className="space-y-5">
          <Field
            key={state.email}
            label="Email"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={state.email}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
          />
          {state.error && <FormError>{state.error}</FormError>}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Logging in…' : 'Log in'}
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
              Try the demo
            </Button>
          )}
          {IS_LOCAL_FIREBASE && (
            <Button
              type="submit"
              name="test"
              value="owner"
              variant="secondary"
              disabled={pending}
              className="w-full"
            >
              Use the test owner
            </Button>
          )}
        </form>
        {/* Full page loads, because the store has its own session. */}
        <p className="mt-6 flex flex-wrap justify-between gap-3 text-sm font-bold text-brand">
          <a href="/reset-password" className="hover:underline">
            Forgot password?
          </a>
          {STORE_URL && (
            <a href={STORE_URL} className="hover:underline">
              Go to the store
            </a>
          )}
        </p>
      </div>
    </main>
  )
}
