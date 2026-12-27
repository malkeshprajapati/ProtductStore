import { describe, expect, it } from 'vitest'
import { json, mockApi, session } from '@/test/utils'
import { request } from './api-client'
import { getSession, setSession } from './session'

const bearer = (init: RequestInit) => new Headers(init.headers).get('Authorization')

describe('request', () => {
  it('renews an expired token once for concurrent requests, then retries them', async () => {
    setSession(session)
    let refreshes = 0
    mockApi((url, init) => {
      if (url.pathname === '/auth/refresh') {
        refreshes++
        return json({ accessToken: 'access-2', refreshToken: 'refresh-2' })
      }
      return bearer(init) === 'Bearer access-2' ? json({ ok: true }) : json({}, 401)
    })

    const results = await Promise.all([request('a'), request('b')])

    expect(results).toEqual([{ ok: true }, { ok: true }])
    expect(refreshes).toBe(1)
    expect(getSession()).toMatchObject({ accessToken: 'access-2', refreshToken: 'refresh-2' })
  })

  it('ends the session when the refresh token is rejected', async () => {
    setSession(session)
    mockApi((url) => json({}, url.pathname === '/auth/refresh' ? 403 : 401))
    await expect(request('a')).rejects.toMatchObject({ status: 401 })
    expect(getSession()).toBeNull()
  })

  it('keeps the session when the refresh fails because of the network', async () => {
    setSession(session)
    mockApi((url) => {
      if (url.pathname === '/auth/refresh') throw new TypeError('offline')
      return json({}, 401)
    })
    await expect(request('a')).rejects.toThrow('offline')
    expect(getSession()).toEqual(session)
  })

  it('does not restore a session that was ended during a refresh', async () => {
    setSession(session)
    mockApi((url) => {
      if (url.pathname !== '/auth/refresh') return json({}, 401)
      setSession(null)
      return json({ accessToken: 'access-2', refreshToken: 'refresh-2' })
    })
    await expect(request('a')).rejects.toMatchObject({ status: 401 })
    expect(getSession()).toBeNull()
  })
})
