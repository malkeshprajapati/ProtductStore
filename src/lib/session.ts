import { useSyncExternalStore } from 'react'

/** Who is signed in. Firebase keeps the credentials; this mirrors the person for the screen. */
export interface Session {
  user: { id: string; email: string; name: string }
}

const listeners = new Set<() => void>()
let current: Session | null = null

export const getSession = () => current

export function setSession(session: Session | null) {
  current = session
  listeners.forEach((listener) => listener())
}

export function subscribeToSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSession = () => useSyncExternalStore(subscribeToSession, getSession)
