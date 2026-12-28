import { AccountError, type Account, type Area } from '@/lib/account'
import { getSession, setSession } from '@/lib/session'

/** Stands in for lib/firebase in tests. The security rules have their own tests. */
const start = () => ({
  accounts: [
    { id: '1', email: 'emily@example.com', name: 'Emily Johnson', phone: '555', verified: true },
  ] as Account[],
  owner: '',
  sent: [] as string[],
  offline: false,
})
export let fake = start()
export const resetFake = () => {
  fake = start()
}

export const PASSWORD = 'correct-password'

const check = () => {
  if (fake.offline) throw new AccountError('offline')
}
const signIn = ({ id, email, name }: Account) => setSession({ user: { id, email, name } })
const byEmail = (email: string) => fake.accounts.find((it) => it.email === email.toLowerCase())

export async function logIn(email: string, password: string, area: Area) {
  check()
  const account = byEmail(email)
  if (!account || password !== PASSWORD) throw new AccountError('rejected')
  if (area === 'admin' && account.id !== fake.owner) throw new AccountError('notOwner')
  signIn(account)
}
export const logInToDemo = async (area: Area) =>
  logIn(fake.accounts.find(({ id }) => id === fake.owner)?.email ?? '', PASSWORD, area)
export const logOut = async () => setSession(null)
export async function register(name: string, email: string) {
  check()
  if (byEmail(email)) throw new AccountError('taken')
  const account = { id: 'new', email, name, phone: '', verified: false }
  fake.accounts.push(account)
  signIn(account)
}
export async function sendPasswordReset(email: string) {
  check()
  fake.sent.push(`reset ${email}`)
}
export const sendConfirmation = async () => void fake.sent.push('confirmation')
export async function loadAccount() {
  check()
  return { ...fake.accounts.find(({ id }) => id === getSession()?.user.id)! }
}
export async function saveAccount(account: Account) {
  check()
  fake.accounts = fake.accounts.map((it) => (it.id === account.id ? account : it))
  signIn(account)
}
const personal = new Map<string, object>()
export const loadPersonal = async (kind: string, id: string) => personal.get(`${kind}/${id}`)
export const savePersonal = async (kind: string, id: string, value: object) =>
  void personal.set(`${kind}/${id}`, value)
