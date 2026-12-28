import { createVerify, generateKeyPairSync } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import demoLogin from './functions/demo-login'

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
})
const ask = (method = 'POST') => demoLogin(new Request('https://store.test/', { method }))

afterEach(() => vi.unstubAllEnvs())

it('signs a short login pass for the demo account', async () => {
  vi.stubEnv('DEMO_USER_ID', 'owner')
  vi.stubEnv(
    'DEMO_SIGNING_KEY',
    JSON.stringify({ client_email: 'demo@project.test', private_key: privateKey }),
  )
  const response = await ask()
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  const text = await response.text()
  expect(text).not.toContain('PRIVATE KEY')

  const [head, body, signature] = (JSON.parse(text) as { token: string }).token.split('.')
  const signed = createVerify('RSA-SHA256').update(`${head}.${body}`)
  expect(signed.verify(publicKey, signature!, 'base64url')).toBe(true)
  const claims = JSON.parse(Buffer.from(body!, 'base64url').toString()) as Record<string, number>
  expect(claims).toMatchObject({ uid: 'owner', iss: 'demo@project.test' })
  expect(claims.exp! - claims.iat!).toBe(300)
})

it('is off until it is set up, and never explains a bad key', async () => {
  vi.stubEnv('DEMO_USER_ID', '')
  expect((await ask()).status).toBe(404)
  expect((await ask('GET')).status).toBe(405)

  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('DEMO_USER_ID', 'owner')
  vi.stubEnv('DEMO_SIGNING_KEY', '{"private_key":"secret-text"}')
  const response = await ask()
  expect(response.status).toBe(500)
  expect(await response.text()).toBe('')
  expect(JSON.stringify(log.mock.calls)).not.toContain('secret-text')
})
