import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { getSession, setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'

async function logIn(username: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Username'), username)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}

it('returns the visitor to the page they asked for after logging in', async () => {
  let sent: unknown
  mockApi((url, init) => {
    if (url.pathname === '/auth/login') {
      sent = JSON.parse(String(init.body))
      return json({ ...session, ...session.user })
    }
    return json({ message: 'not found' }, 404)
  })
  const router = renderApp('/list/7')
  await logIn('emilys', 'secret')

  expect(await screen.findByText('Product not found')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/list/7')
  expect(sent).toEqual({ username: 'emilys', password: 'secret' })
})

it('rejects bad credentials without creating a session, and keeps the username', async () => {
  mockApi(() => json({ message: 'Invalid credentials' }, 400))
  renderApp('/login')
  await logIn('emilys', 'wrong')

  expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password.')
  expect(screen.getByLabelText('Username')).toHaveValue('emilys')
  expect(getSession()).toBeNull()
})

it('logs out to the login page', async () => {
  setSession(session)
  mockApi(() => json({ message: 'not found' }, 404))
  renderApp('/list/7')
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))
  expect(await screen.findByLabelText('Username')).toBeInTheDocument()
})
