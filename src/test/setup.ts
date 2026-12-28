import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { setSession } from '@/lib/session'
import { clearToasts } from '@/lib/toast'
import { clearStore } from './fake-db'
import { resetFake } from './fake-firebase'
import { configure } from '@testing-library/react'

vi.mock('@/lib/firebase', () => import('./fake-firebase'))
vi.mock('@/features/store/db', () => import('./fake-db'))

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
  clearStore()
  setSession(null)
  resetFake()
  clearToasts()
  vi.restoreAllMocks()
})

// The first test of a file also loads the page's code, which takes longer on a busy computer.
configure({ asyncUtilTimeout: 4000 })
