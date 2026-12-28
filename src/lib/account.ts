export interface Account {
  id: string
  email: string
  name: string
  phone: string
  /** Whether they have proved the email address is theirs. */
  verified: boolean
}

/** The store and its admin panel have separate logins. Only the owner's account works in both. */
export type Area = 'store' | 'admin'

/** "notOwner" is only for the admin panel, which nobody else may enter. */
export type AccountProblem =
  | 'notOwner'
  | 'rejected'
  | 'taken'
  | 'weak'
  | 'invalid'
  | 'busy'
  | 'offline'
  | 'failed'

/** A failed account request, with a reason the screen can explain. */
export class AccountError extends Error {
  readonly problem: AccountProblem

  constructor(problem: AccountProblem, cause?: unknown) {
    super(problem, { cause })
    this.name = 'AccountError'
    this.problem = problem
  }
}

export const MIN_PASSWORD = 8
