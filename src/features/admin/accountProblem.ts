import { AccountError, type AccountProblem } from '@/lib/account'
import { explainProblem } from '@/lib/problem'

const PROBLEMS: Partial<Record<AccountProblem, string>> = {
  rejected: 'Incorrect email or password.',
  notOwner: 'This account is for the store, not the admin panel.',
  busy: 'Too many attempts. Wait a few minutes and try again.',
  offline: 'The server could not be reached. Check your connection, then try again.',
}

/** Says in the admin panel why an account request failed. */
export const explainAccountProblem = (error: unknown) =>
  error instanceof AccountError
    ? (PROBLEMS[error.problem] ?? 'Something went wrong. Try again in a moment.')
    : explainProblem(error).text
