import { useSyncExternalStore } from 'react'

/** A value kept in this browser and shared by every tab. `parse` must accept anything. */
export function createPersisted<T>(key: string, parse: (value: unknown) => T) {
  const listeners = new Set<() => void>()
  const changed = new Set<() => void>()

  const read = () => {
    try {
      return parse(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      return parse(null)
    }
  }
  let current = read()
  const emit = () => listeners.forEach((listener) => listener())

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) {
      current = read()
      emit()
    }
  })

  const get = () => current
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  return {
    get,
    /** Changes made to match the account say "sync", and are not reported by `onChange`. */
    set(value: T, source?: 'sync') {
      current = value
      localStorage.setItem(key, JSON.stringify(value))
      emit()
      if (source !== 'sync') changed.forEach((listener) => listener())
    },
    /** Calls back when this tab changes the value. */
    onChange(listener: () => void) {
      changed.add(listener)
      return () => {
        changed.delete(listener)
      }
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}
