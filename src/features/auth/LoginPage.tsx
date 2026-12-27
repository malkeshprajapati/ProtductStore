import { CircleAlert, ShoppingBag } from 'lucide-react'
import { useActionState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { ApiError } from '@/lib/api-client'
import { IS_DEMO_API } from '@/lib/env'
import { useSession } from '@/lib/session'
import { login } from './api'

// Published test account: https://dummyjson.com/docs/auth
const DEMO = { username: 'emilys', password: 'emilyspass' }

interface FormState {
  username: string
  error?: string
}

async function submit(_previous: FormState, form: FormData): Promise<FormState> {
  const demo = form.get('intent') === 'demo'
  const username = demo ? DEMO.username : String(form.get('username')).trim()
  const password = demo ? DEMO.password : String(form.get('password'))

  if (!username || !password) return { username, error: 'Enter your username and password.' }
  try {
    await login(username, password)
    return { username }
  } catch (error) {
    const rejected = error instanceof ApiError && error.status < 500
    return {
      username,
      error: rejected
        ? 'Incorrect username or password.'
        : 'We could not reach the server. Check your connection and try again.',
    }
  }
}

export function LoginPage() {
  const session = useSession()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [state, action, pending] = useActionState(submit, { username: '' })

  if (session) return <Navigate to={from} replace />

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <title>Log in · Store</title>
      <section className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <p className="flex items-center gap-2 text-xl font-bold">
          <ShoppingBag className="size-6" aria-hidden />
          Store
        </p>
        <p className="max-w-md text-4xl leading-tight font-bold">
          Find the right product, with the details that matter.
        </p>
        <p className="text-sm text-white/70">Search, compare prices and read customer reviews.</p>
      </section>

      <section className="grid place-items-center px-4 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-bold">Welcome back</h1>
          <p className="mt-2 mb-8 text-muted">Log in to browse the catalogue.</p>

          <form action={action} noValidate className="space-y-5">
            <Field
              // Remounted per attempt: React resets the form after an action.
              key={state.username}
              label="Username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              defaultValue={state.username}
            />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
            />
            {state.error && (
              <p role="alert" className="flex gap-2 rounded-lg bg-brand-soft p-3 text-sm font-bold">
                <CircleAlert className="size-5 shrink-0 text-brand" aria-hidden />
                {state.error}
              </p>
            )}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? 'Logging in…' : 'Log in'}
            </Button>
            {IS_DEMO_API && (
              <Button
                type="submit"
                name="intent"
                value="demo"
                variant="secondary"
                disabled={pending}
                className="w-full"
              >
                Use the demo account
              </Button>
            )}
          </form>
        </div>
      </section>
    </main>
  )
}
