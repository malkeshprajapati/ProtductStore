import { API_BASE_URL } from './env'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Reads from the catalogue API, which is public. */
export async function request<T>(path: string, { signal }: { signal?: AbortSignal } = {}) {
  const response = await fetch(`${API_BASE_URL}/${path}`, { signal })
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null
    throw new ApiError(response.status, payload?.message ?? `Request failed (${response.status})`)
  }
  return (await response.json()) as T
}
