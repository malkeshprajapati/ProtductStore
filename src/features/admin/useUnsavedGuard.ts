import { useCallback, useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/** Stops the user from leaving a form with unsaved edits without confirming. */
export function useUnsavedGuard() {
  const dirty = useRef(false)
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirty.current &&
        currentLocation.pathname + currentLocation.search !==
          nextLocation.pathname + nextLocation.search,
      [],
    ),
  )
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value
  }, [])

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  return { blocker, setDirty }
}
