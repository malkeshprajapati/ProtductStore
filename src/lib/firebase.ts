import { FirebaseError, initializeApp } from 'firebase/app'
import {
  browserLocalPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  initializeFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore/lite'
import { AccountError, type Account, type AccountProblem, type Area } from './account'
import { AREA, FIREBASE_CONFIG, IS_LOCAL_FIREBASE } from './env'
import { problemOf } from './problem'
import { setSession } from './session'

/** Everything the app asks of Firebase. Who may do it is decided in firestore.rules. */
// Sessions are kept by this name, so the owner and a shopper can be signed in side by side.
const app = initializeApp(FIREBASE_CONFIG, AREA)
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
})
/** Optional fields that are missing are left out, rather than refused. */
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true })
if (IS_LOCAL_FIREBASE) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8181)
}

type Saved = Omit<Account, 'id'>

const PROBLEMS: Record<string, AccountProblem> = {
  'auth/invalid-credential': 'rejected',
  'auth/wrong-password': 'rejected',
  'auth/user-not-found': 'rejected',
  'auth/user-disabled': 'rejected',
  'auth/email-already-in-use': 'taken',
  'auth/weak-password': 'weak',
  'auth/password-does-not-meet-requirements': 'weak',
  'auth/invalid-email': 'invalid',
  'auth/too-many-requests': 'busy',
}

async function explain<T>(work: Promise<T>): Promise<T> {
  try {
    return await work
  } catch (error) {
    const code = error instanceof FirebaseError ? error.code : ''
    const offline =
      code === 'auth/network-request-failed' || (!code && problemOf(error) === 'offline')
    throw new AccountError(PROBLEMS[code] ?? (offline ? 'offline' : 'failed'), error)
  }
}

// While settling, the account exists before it has a name; while logging in, before it is known
// to belong here.
let settling = false

const show = (user: User | null) =>
  setSession(
    user && { user: { id: user.uid, email: user.email ?? '', name: user.displayName ?? '' } },
  )

/** Follows sign-ins and sign-outs, in other tabs too. Resolves once it is known who is signed in. */
export async function startSession() {
  // Left by the version that signed in to the demo API.
  localStorage.removeItem('store.session')
  onAuthStateChanged(auth, (user) => {
    if (!settling) show(user)
  })
  await auth.authStateReady()
}

function currentUser() {
  if (!auth.currentUser) throw new AccountError('rejected')
  return auth.currentUser
}

export async function logIn(email: string, password: string, area: Area) {
  settling = true
  try {
    await explain(signInWithEmailAndPassword(auth, email, password))
    if (area === 'admin' && !(await isOwner())) throw new AccountError('notOwner')
  } catch (error) {
    await signOut(auth)
    if (error instanceof AccountError) throw error
    throw new AccountError(problemOf(error) === 'offline' ? 'offline' : 'failed', error)
  } finally {
    settling = false
    show(auth.currentUser)
  }
}

/**
 * Logs in to the demo account. The server does it, so no password is ever sent here. Firebase has
 * no call for taking over a session, but picks up one kept in the browser when the page loads. The
 * layout is that of its `User.toJSON()`.
 */
export async function logInToDemo() {
  const session = await explain(
    (async () => {
      const response = await fetch('/.netlify/functions/demo-login', { method: 'POST' })
      if (!response.ok) throw new Error(`Demo login: ${response.status}`)
      return (await response.json()) as Record<
        'id' | 'email' | 'name' | 'idToken' | 'refreshToken' | 'expiresIn',
        string
      >
    })(),
  )
  const user = {
    uid: session.id,
    email: session.email,
    displayName: session.name,
    // Firebase fills in the rest when the page loads.
    emailVerified: false,
    isAnonymous: false,
    providerData: [],
    stsTokenManager: {
      accessToken: session.idToken,
      refreshToken: session.refreshToken,
      expirationTime: Date.now() + Number(session.expiresIn) * 1000,
    },
  }
  localStorage.setItem(
    `firebase:authUser:${FIREBASE_CONFIG.apiKey}:${app.name}`,
    JSON.stringify(user),
  )
  window.location.reload()
  // Keeps the button busy until the page is gone.
  await new Promise(() => {})
}

export const logOut = () => signOut(auth)

export async function register(name: string, email: string, password: string) {
  settling = true
  try {
    const { user } = await explain(createUserWithEmailAndPassword(auth, email, password))
    // The account now exists. Both of these can be done again from the profile page.
    await Promise.allSettled([updateProfile(user, { displayName: name }), sendEmailVerification(user)])
  } finally {
    settling = false
    show(auth.currentUser)
  }
}

/** Says nothing about whether the address has an account. */
export const sendPasswordReset = (email: string) =>
  explain(
    sendPasswordResetEmail(auth, email).catch((error: unknown) => {
      if (!(error instanceof FirebaseError && error.code === 'auth/user-not-found')) throw error
    }),
  )

export const sendConfirmation = () => explain(sendEmailVerification(currentUser()))

/** The signed-in person's account. Creates its record the first time. */
export async function loadAccount(): Promise<Account> {
  const user = currentUser()
  // They may have confirmed their email since signing in.
  await user.reload()
  const { claims } = await user.getIdTokenResult()
  if (user.emailVerified !== !!claims.email_verified) await user.getIdToken(true)

  const record = doc(db, 'users', user.uid)
  const saved = (await getDoc(record)).data() as Saved | undefined
  const account: Saved = {
    email: user.email ?? '',
    name: saved?.name || (user.displayName ?? ''),
    phone: saved?.phone ?? '',
    verified: user.emailVerified,
  }
  if (saved?.email !== account.email || saved.verified !== account.verified) {
    await setDoc(record, account)
  }
  return { id: user.uid, ...account }
}

export async function saveAccount({ id, ...account }: Account) {
  await setDoc(doc(db, 'users', id), account)
  await updateProfile(currentUser(), { displayName: account.name })
  show(auth.currentUser)
}

/** Whether the signed-in person owns the store. firestore.rules lets nobody change who does. */
export async function isOwner() {
  return (await getDoc(doc(db, 'staff', currentUser().uid))).data()?.role === 'owner'
}

export type PersonalKind = 'carts' | 'wishlists' | 'preferences'

/** One person's cart, wishlist, or country and language. */
export async function loadPersonal(kind: PersonalKind, id: string) {
  return (await getDoc(doc(db, kind, id))).data()
}

export const savePersonal = (kind: PersonalKind, id: string, value: object) =>
  setDoc(doc(db, kind, id), { ...value, updatedAt: serverTimestamp() })
