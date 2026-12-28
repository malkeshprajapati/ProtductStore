import type { MessageKey } from '@/features/region/messages'
import { AccountError } from '@/lib/account'

/** The text that explains a failed account request. */
export function problemKey(error: unknown): MessageKey {
  const problem = error instanceof AccountError ? error.problem : 'offline'
  // Only the admin panel, which has its own texts, reports "notOwner".
  return `account.${problem === 'notOwner' ? 'rejected' : problem}`
}
