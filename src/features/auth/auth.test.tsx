import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { setPreference } from '@/features/region/preference'
import { getSession, setSession } from '@/lib/session'
import { fake, PASSWORD } from '@/test/fake-firebase'
import { json, mockApi, renderApp, session } from '@/test/utils'

beforeEach(() => {
  mockApi(() => json({ message: 'not found' }, 404))
})

async function logIn(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}

it('asks for a login only where an account is needed, and then goes there', async () => {
  const router = renderApp('/orders')
  await logIn('emily@example.com', PASSWORD)
  expect(await screen.findByText('You have no orders yet')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/orders')
})

it('lets a guest look around, and returns them to the same page after logging in', async () => {
  const router = renderApp('/list/7')
  expect(await screen.findByText('Product not found')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Log in' }))
  await logIn('emily@example.com', PASSWORD)
  expect(await screen.findByRole('button', { name: 'Log out' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/list/7')
})

it('rejects bad credentials without creating a session, and keeps the email', async () => {
  renderApp('/login')
  await logIn('emily@example.com', 'wrong')
  expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.')
  expect(screen.getByLabelText('Email')).toHaveValue('emily@example.com')
  expect(getSession()).toBeNull()
})

it('says when the server cannot be reached', async () => {
  fake.offline = true
  renderApp('/login')
  await logIn('emily@example.com', PASSWORD)
  expect(await screen.findByRole('alert')).toHaveTextContent('We could not reach the server.')
})

it('leaves the account pages on logging out', async () => {
  setSession(session)
  renderApp('/orders')
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))
  expect(await screen.findByLabelText('Email')).toBeInTheDocument()
})

it('registers a new shopper, checking the password and the email', async () => {
  renderApp('/register')
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Full name'), 'Nia New')
  await user.type(screen.getByLabelText('Email'), 'emily@example.com')
  await user.type(screen.getByLabelText(/^Password/), 'short{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent('at least 8 characters')
  await user.type(screen.getByLabelText(/^Password/), 'long-enough{Enter}')
  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent('That email already has an account.'),
  )
  await user.clear(screen.getByLabelText('Email'))
  await user.type(screen.getByLabelText('Email'), 'nia@example.com')
  await user.type(screen.getByLabelText(/^Password/), 'long-enough{Enter}')
  await waitFor(() => expect(getSession()?.user.name).toBe('Nia New'))
})

it('sends a password link without saying whether the account exists', async () => {
  renderApp('/reset-password')
  await userEvent.type(await screen.findByLabelText('Email'), 'nobody@example.com{Enter}')
  expect(await screen.findByRole('status')).toHaveTextContent('If nobody@example.com has an account')
  expect(fake.sent).toEqual(['reset nobody@example.com'])
})

it('saves profile details, and offers to confirm the email', async () => {
  fake.accounts[0]!.verified = false
  setSession(session)
  renderApp('/profile')
  const user = userEvent.setup()
  const name = await screen.findByLabelText('Full name')
  await user.clear(name)
  await user.type(name, 'Emily Smith{Enter}')
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Emily Smith' })).toBeInTheDocument()
  expect(getSession()?.user.name).toBe('Emily Smith')
  await user.click(screen.getByRole('button', { name: 'Send confirmation email' }))
  expect(await screen.findByText(/^Sent\./)).toBeInTheDocument()
})

it('asks for what is missing in the language of the shopper', async () => {
  setPreference({ country: 'SA', language: 'ar' })
  renderApp('/login')
  await userEvent.click(await screen.findByRole('button', { name: 'تسجيل الدخول' }))
  expect(document.documentElement).toHaveAttribute('dir', 'rtl')
  expect(screen.getByLabelText('البريد الإلكتروني')).toHaveAccessibleDescription('املأ هذا الحقل.')
  setPreference({ country: undefined, language: undefined })
})
