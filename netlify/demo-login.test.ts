import { afterEach, expect, it, vi } from 'vitest'
import demoLogin from './functions/demo-login'

const ask = (method = 'POST') => demoLogin(new Request('https://store.test/', { method }))
const setUp = () => {
  vi.stubEnv('DEMO_EMAIL', 'owner@example.com')
  vi.stubEnv('DEMO_PASSWORD', 'secret-text')
}

afterEach(() => vi.unstubAllEnvs())

it('logs in on the server and passes on only the session', async () => {
  setUp()
  const firebase = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_, init) => {
    expect(String(init?.body)).toContain('secret-text')
    return Response.json({
      localId: '7',
      email: 'owner@example.com',
      idToken: 'id',
      refreshToken: 'refresh',
      expiresIn: '3600',
      other: 'secret-text',
    })
  })
  const response = await ask()
  expect(firebase).toHaveBeenCalledOnce()
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toEqual({
    id: '7',
    email: 'owner@example.com',
    name: '',
    idToken: 'id',
    refreshToken: 'refresh',
    expiresIn: '3600',
  })
})

it('is off until it is set up, and tells visitors nothing about a failure', async () => {
  const firebase = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () =>
      Response.json({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }, { status: 400 }),
    )
  vi.stubEnv('DEMO_PASSWORD', '')
  expect((await ask()).status).toBe(404)
  setUp()
  expect((await ask('GET')).status).toBe(405)
  expect(firebase).not.toHaveBeenCalled()

  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const response = await ask()
  expect(response.status).toBe(502)
  expect(await response.text()).toBe('')
  expect(JSON.stringify(log.mock.calls)).toContain('INVALID_LOGIN_CREDENTIALS')
  expect(JSON.stringify(log.mock.calls)).not.toContain('secret-text')
})
