import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { setSession } from '@/lib/session'

// jsdom has no layout, so nothing ever scrolls into view.
vi.stubGlobal(
  'IntersectionObserver',
  class {
    observe() {}
    disconnect() {}
  },
)
window.scrollTo = () => {}

afterEach(() => {
  cleanup()
  setSession(null)
  vi.restoreAllMocks()
})
