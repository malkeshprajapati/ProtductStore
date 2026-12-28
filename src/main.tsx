import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/app/styles.css'
import { startSession } from '@/lib/firebase'

// First find out who is signed in, so nobody sees the login page for a moment on every visit.
await startSession()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
