import { useSyncExternalStore } from 'react'

export interface Session {
  accessToken: string
  refreshToken: string
  user: { firstName: string; lastName: string; image: string }
}

const KEY = 'store.session'
const listeners = new Set<() => void>()
let current = read()

function read(): Session | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null
    return value?.accessToken && value.user ? value : null
  } catch {
    return null
  }
}

function emit() {
  listeners.forEach((listener) => listener())
}

// Keep tabs in step: signing out in one signs out the others.
window.addEventListener('storage', (event) => {
  if (event.key === KEY || event.key === null) {
    current = read()
    emit()
  }
})

export const getSession = () => current

export function setSession(session: Session | null) {
  current = session
  if (session) localStorage.setItem(KEY, JSON.stringify(session))
  else localStorage.removeItem(KEY)
  emit()
}

export function subscribeToSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSession = () => useSyncExternalStore(subscribeToSession, getSession)
