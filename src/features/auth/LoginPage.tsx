import { BadgePercent, CircleAlert, Search, ShoppingBag, Star } from 'lucide-react'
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

const BENEFITS = [
  { icon: Search, text: 'Search the whole store in seconds' },
  { icon: BadgePercent, text: 'See every discount and what you save' },
  { icon: Star, text: 'Read ratings and customer reviews' },
]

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
      <section className="hidden flex-col justify-between bg-linear-160 from-ink to-brand p-14 text-white lg:flex">
        <p className="flex items-center gap-2 text-2xl font-bold">
          <ShoppingBag className="size-7" aria-hidden />
          Store
        </p>
        <p className="max-w-lg text-5xl leading-[1.1] font-bold text-balance xl:text-6xl">
          Everything you love, in one store.
        </p>
        <ul className="space-y-4">
          {BENEFITS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-4">
              <span className="grid size-11 place-items-center rounded-full bg-white/15">
                <Icon className="size-5" aria-hidden />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid place-items-center px-4 py-12">
        <div className="w-full max-w-sm">
          <p className="mb-10 flex items-center gap-2 text-2xl font-bold text-brand lg:hidden">
            <ShoppingBag className="size-7" aria-hidden />
            Store
          </p>
          <h1 className="text-4xl font-bold">Welcome back</h1>
          <p className="mt-2 mb-8 text-muted">Log in to explore the store.</p>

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
