import type { MessageKey } from '@/features/region/messages'
import { AccountError } from '@/lib/account'
import { problemOf } from '@/lib/problem'

/** The text that explains a failed request. */
export function problemKey(error: unknown): MessageKey {
  if (!(error instanceof AccountError)) {
    return problemOf(error) === 'offline' ? 'account.offline' : 'account.failed'
  }
  const { problem } = error
  // Only the admin panel, which has its own texts, reports "notOwner".
  return `account.${problem === 'notOwner' ? 'rejected' : problem}`
}
