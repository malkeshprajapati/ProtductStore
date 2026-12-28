import type { Blocker } from 'react-router'
import { Dialog } from './Dialog'

export function UnsavedDialog({ blocker }: { blocker: Blocker }) {
  if (blocker.state !== 'blocked') return null
  return (
    <Dialog
      title="Leave without saving?"
      confirmLabel="Leave page"
      onConfirm={() => blocker.proceed()}
      onClose={() => blocker.reset()}
    >
      Your changes on this page have not been saved.
    </Dialog>
  )
}
