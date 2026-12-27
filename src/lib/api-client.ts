import { API_BASE_URL } from './env'
import { getSession, setSession } from './session'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  body?: unknown
  signal?: AbortSignal
}

async function send<T>(path: string, { body, signal }: RequestOptions, token?: string): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}/auth/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null
    throw new ApiError(response.status, payload?.message ?? `Request failed (${response.status})`)
  }
  return (await response.json()) as T
}

/** For endpoints that establish a session, so carry no token. */
export const publicRequest = <T>(path: string, options: RequestOptions = {}) =>
  send<T>(path, options)

let refreshing: Promise<string | null> | null = null

/** Returns a fresh access token, or null once the session is over. */
async function refreshAccessToken(): Promise<string | null> {
  const session = getSession()
  if (!session) return null

  // The session may have ended or changed hands while we were waiting.
  const stillCurrent = () => getSession()?.refreshToken === session.refreshToken

  try {
    const tokens = await publicRequest<{ accessToken: string; refreshToken: string }>('refresh', {
      body: { refreshToken: session.refreshToken },
    })
    if (!stillCurrent()) return null
    setSession({ ...session, ...tokens })
    return tokens.accessToken
  } catch (error) {
    // Only a rejection ends the session; being offline should not sign anyone out.
    if (!(error instanceof ApiError) || error.status >= 500) throw error
    if (stillCurrent()) setSession(null)
    return null
  }
}

/** Authenticated request. Renews an expired access token once, then retries. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = getSession()?.accessToken
  try {
    return await send<T>(path, options, token)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error

    const latest = getSession()?.accessToken
    let renewed: string | null
    if (latest && latest !== token) {
      renewed = latest // Another request already renewed it.
    } else {
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null
      })
      renewed = await refreshing
    }
    if (!renewed) throw error
    return send<T>(path, options, renewed)
  }
}
