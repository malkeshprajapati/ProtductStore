import { FirebaseError } from 'firebase/app'

export type Problem = 'offline' | 'signedOut' | 'denied' | 'quota' | 'tooLarge' | 'busy' | 'unknown'

/** One item is bigger than the database accepts. */
export class TooLargeError extends Error {}

const CODES: Record<string, Problem> = {
  unavailable: 'offline',
  'deadline-exceeded': 'offline',
  unauthenticated: 'signedOut',
  'permission-denied': 'denied',
  'resource-exhausted': 'quota',
  aborted: 'busy',
  'failed-precondition': 'busy',
}

const codeOf = (error: unknown) =>
  error instanceof FirebaseError ? error.code.replace(/^\w+\//, '') : ''

/** Why a request failed, so that the screen can say what to do about it. */
export function problemOf(error: unknown): Problem {
  if (error instanceof TooLargeError) return 'tooLarge'
  const known = CODES[codeOf(error)]
  if (known) return known
  // Without a connection the browser gives a TypeError, which Firestore passes on without a reason.
  const unreachable =
    error instanceof TypeError ||
    (codeOf(error) === 'unknown' && /Request failed with error/.test((error as Error).message))
  return unreachable || !navigator.onLine ? 'offline' : 'unknown'
}

const ADMIN_TEXTS: Record<Problem, string> = {
  offline: 'The server could not be reached. Check your connection, then try again.',
  signedOut: 'Your session has ended. Log in again in another tab, then save.',
  denied:
    'This account is not allowed to do that. Log in as the store’s owner. If you are the owner, the security rules in Firebase need updating.',
  quota: 'The database has reached its free limit for today. It resets at midnight Pacific time.',
  tooLarge: 'It is too large. Remove some images, or use smaller ones.',
  busy: 'Someone else was saving at the same moment. Try again.',
  unknown: 'Something went wrong. Try again in a moment.',
}

/** Says in the admin panel why something failed. */
export function explainProblem(error: unknown) {
  const problem = problemOf(error)
  const code = codeOf(error)
  return {
    text: ADMIN_TEXTS[problem] + (problem === 'unknown' && code ? ` (Code: ${code})` : ''),
    /** Whether trying the same again could work. */
    retry: !['denied', 'signedOut', 'tooLarge'].includes(problem),
  }
}
