import { createSign } from 'node:crypto'

/**
 * Logs a visitor in to the account in DEMO_USER_ID, without a password reaching the browser.
 * Answers with a login pass that Firebase accepts once signed by one of the project's service
 * accounts. DEMO_SIGNING_KEY holds that account's key file; without it there is no demo login.
 */
const AUDIENCE =
  'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit'
const LIFETIME = 5 * 60

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

export default async function demoLogin(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers })

  const { DEMO_SIGNING_KEY, DEMO_USER_ID } = process.env
  if (!DEMO_SIGNING_KEY || !DEMO_USER_ID) return new Response(null, { status: 404, headers })

  try {
    const key = JSON.parse(DEMO_SIGNING_KEY) as { client_email: string; private_key: string }
    const now = Math.floor(Date.now() / 1000)
    const content = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
      iss: key.client_email,
      sub: key.client_email,
      aud: AUDIENCE,
      iat: now,
      exp: now + LIFETIME,
      uid: DEMO_USER_ID,
    })}`
    const signature = createSign('RSA-SHA256').update(content).sign(key.private_key, 'base64url')
    return Response.json({ token: `${content}.${signature}` }, { headers })
  } catch {
    // Says nothing about the key, not even in the log.
    console.error('DEMO_SIGNING_KEY is not a usable service account key file')
    return new Response(null, { status: 500, headers })
  }
}
