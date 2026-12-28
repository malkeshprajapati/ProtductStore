import { LIVE_CONFIG } from '../../src/lib/firebase-config'

/**
 * Logs a visitor in to the demo account. The password stays on the server, in DEMO_PASSWORD; the
 * browser gets only what Firebase answers, as after any login. Without it there is no demo login.
 */
export default async function demoLogin(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers })

  const { DEMO_EMAIL, DEMO_PASSWORD, FIREBASE_AUTH_EMULATOR_HOST: local } = process.env
  if (!DEMO_EMAIL || !DEMO_PASSWORD) return new Response(null, { status: 404, headers })

  const service = `${local ? `http://${local}/` : 'https://'}identitytoolkit.googleapis.com/v1`
  try {
    const response = await fetch(
      `${service}/accounts:signInWithPassword?key=${LIVE_CONFIG.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: DEMO_EMAIL.trim(),
          password: DEMO_PASSWORD,
          returnSecureToken: true,
        }),
      },
    )
    const answer = (await response.json()) as Record<string, string> & {
      error?: { message: string }
    }
    if (!response.ok) throw new Error(answer.error?.message ?? String(response.status))
    const { localId, email, displayName, idToken, refreshToken, expiresIn } = answer
    return Response.json(
      { id: localId, email, name: displayName ?? '', idToken, refreshToken, expiresIn },
      { headers },
    )
  } catch (error) {
    // Firebase's reason, such as INVALID_LOGIN_CREDENTIALS. It never repeats the password.
    console.error('Demo login failed:', error instanceof Error ? error.message : 'unknown')
    return new Response(null, { status: 502, headers })
  }
}
