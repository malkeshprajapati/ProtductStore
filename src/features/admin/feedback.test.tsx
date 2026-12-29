import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FirebaseError } from 'firebase/app'
import { beforeEach, expect, it, vi } from 'vitest'
import * as db from '@/features/store/db'
import { DEFAULT_SITE } from '@/features/site/model'
import { createStore } from '@/features/store/model'
import { explainProblem, problemOf, TooLargeError } from '@/lib/problem'
import { setSession } from '@/lib/session'
import { json, mockApi, renderApp, session } from '@/test/utils'

const page = { slug: 'about', title: 'About us', body: 'Hello', visible: true }

beforeEach(async () => {
  setSession(session)
  mockApi(() => json({}, 404))
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false
  }
  await db.updateStore(
    (store) => ({ ...store, site: { ...DEFAULT_SITE, pages: [page] } }),
    createStore([], ['beauty']),
  )
})

it('tells apart the reasons for a failure', () => {
  const firebase = (code: string, message = '') => new FirebaseError(code, message)
  expect(problemOf(firebase('permission-denied'))).toBe('denied')
  expect(problemOf(firebase('resource-exhausted'))).toBe('quota')
  expect(problemOf(firebase('unknown', 'Request failed with error: undefined'))).toBe('offline')
  expect(problemOf(new TypeError('Failed to fetch'))).toBe('offline')
  expect(problemOf(new TooLargeError())).toBe('tooLarge')
  expect(problemOf(new Error())).toBe('unknown')
  expect(explainProblem(firebase('permission-denied')).retry).toBe(false)
  expect(explainProblem(firebase('internal')).text).toContain('(Code: internal)')
})

it('shows that a delete is under way, and leaves only once it is done', async () => {
  let finish = () => {}
  const router = renderApp('/admin/pages/about')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('dialog', { name: 'Delete About us?' })
  const original = db.updateStore
  vi.spyOn(db, 'updateStore').mockImplementation(async (...args) => {
    await new Promise<void>((resolve) => (finish = resolve))
    return original(...args)
  })
  const confirm = within(dialog).getByRole('button', { name: 'Delete' })
  await userEvent.click(confirm)
  expect(confirm).toBeDisabled()
  expect(confirm).toHaveAttribute('aria-busy', 'true')
  expect(screen.getByText('Saving…')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/admin/pages/about')

  await act(async () => finish())
  await waitFor(() => expect(router.state.location.pathname).toBe('/admin/pages'))
  expect(await screen.findByText('Deleted page “About us”')).toBeInTheDocument()
  expect(screen.queryByText('Saving…')).not.toBeInTheDocument()
})

it('says why a save failed, keeps the text, and can try again', async () => {
  const router = renderApp('/admin/pages/about')
  const text = await screen.findByLabelText('Text')
  await userEvent.type(text, ' there')
  const save = vi.spyOn(db, 'updateStore')
  save.mockRejectedValueOnce(new FirebaseError('permission-denied', ''))
  await userEvent.click(screen.getByRole('button', { name: 'Save page' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Not saved')
  expect(screen.getByRole('alert')).toHaveTextContent('not allowed to do that')
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()

  save.mockRejectedValueOnce(new FirebaseError('unavailable', ''))
  await userEvent.click(screen.getByRole('button', { name: 'Save page' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/admin/pages'))
  expect(screen.queryByText('Not saved')).not.toBeInTheDocument()
  expect((await db.readStore())!.site!.pages[0]!.body).toBe('Hello there')
})

it('explains a wrong field beside it, and lets another field be the answer', async () => {
  renderApp('/admin/countries/IN')
  const user = userEvent.setup()
  const least = await screen.findByLabelText('Shortest (days)')
  const most = screen.getByLabelText('Longest (days)')
  await user.clear(least)
  await user.click(screen.getByRole('button', { name: 'Save country' }))
  expect(least).toHaveFocus()
  expect(least).toHaveAccessibleDescription('Fill in this field.')

  await user.type(least, '50')
  expect(least).not.toHaveAccessibleDescription()
  await user.click(screen.getByRole('button', { name: 'Save country' }))
  expect(most).toHaveAccessibleDescription('This is shorter than the shortest time.')
  await user.clear(least)
  await user.type(least, '1')
  await user.click(screen.getByRole('button', { name: 'Save country' }))
  expect(await screen.findByText(/^Changed country/)).toBeInTheDocument()
})

it('opens the owner’s profile from the header, and saves it', async () => {
  const router = renderApp('/admin/pages')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('link', { name: /^Your profile/ }))
  expect(await screen.findByRole('heading', { name: 'Your profile' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/admin/profile')
  const name = screen.getByLabelText('Full name')
  await user.clear(name)
  await user.type(name, 'Sam Lee')
  await user.click(screen.getByRole('button', { name: 'Save profile' }))
  expect(await screen.findByText('Profile saved')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Your profile, Sam Lee' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Email me a link' }))
  expect(await screen.findByText(/^A link is on its way/)).toBeInTheDocument()
})
