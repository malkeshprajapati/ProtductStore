import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/app/styles.css'
import { startSession } from '@/lib/firebase'

// The app waits for this, so nobody sees the login page for a moment on every visit.
const session = startSession()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App session={session} />
  </StrictMode>,
)
