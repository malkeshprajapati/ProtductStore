import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  kind: 'success' | 'error'
  title: string
  text?: string
  onRetry?: () => void
  /** A new message replaces the last one with the same topic. */
  topic?: string
}

const LIMIT = 3
let toasts: Toast[] = []
let lastId = 0
const listeners = new Set<() => void>()

function set(next: Toast[]) {
  toasts = next
  listeners.forEach((listener) => listener())
}

/** Shows a short message in the corner. Good news leaves by itself; a problem waits. */
export function toast(message: Omit<Toast, 'id'>) {
  const others = toasts.filter(({ topic }) => !topic || topic !== message.topic)
  set([...others, { ...message, id: ++lastId }].slice(-LIMIT))
}

export const dismissToast = (id: number) => set(toasts.filter((it) => it.id !== id))
export const clearToasts = () => set([])

export const useToasts = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => toasts,
  )
