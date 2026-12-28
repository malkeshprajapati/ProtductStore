import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment

const person = (id: string, verified = true) => ({
  email: `${id}@example.com`,
  name: id,
  phone: '',
  verified,
})
const staff = (id: string, role: string) => ({ email: `${id}@example.com`, name: id, role })
const as = (id: string, verified = true) =>
  env
    .authenticatedContext(id, { email: `${id}@example.com`, email_verified: verified })
    .firestore()

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-store',
    firestore: { host: '127.0.0.1', port: 8181, rules: readFileSync('firestore.rules', 'utf8') },
  })
})
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    for (const id of ['owner', 'shopper']) {
      await setDoc(doc(db, 'users', id), person(id))
      if (id !== 'shopper') await setDoc(doc(db, 'staff', id), staff(id, id))
    }
    await setDoc(doc(db, 'users', 'unsure'), person('unsure', false))
  })
})
afterAll(() => env.cleanup())

describe('someone not signed in', () => {
  it('reads and writes nothing', async () => {
    const db = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'users/shopper')))
    await assertFails(getDoc(doc(db, 'staff/owner')))
    await assertFails(setDoc(doc(db, 'users/x'), person('x')))
    await assertFails(setDoc(doc(db, 'products/x'), { price: 1 }))
  })
})

describe('a shopper', () => {
  it('keeps their own record and sees no one else’s', async () => {
    const db = as('shopper')
    await assertSucceeds(getDoc(doc(db, 'users/shopper')))
    await assertSucceeds(updateDoc(doc(db, 'users/shopper'), { name: 'New', phone: '123' }))
    await assertFails(getDoc(doc(db, 'users/owner')))
    await assertFails(getDocs(collection(db, 'users')))
    await assertFails(updateDoc(doc(db, 'users/owner'), { name: 'Hacked' }))
  })

  it('cannot claim another email, a confirmed email or extra fields', async () => {
    const mine = doc(as('shopper'), 'users/shopper')
    await assertFails(updateDoc(mine, { email: 'owner@example.com' }))
    await assertFails(updateDoc(mine, { role: 'owner' }))
    await assertFails(setDoc(doc(as('unsure', false), 'users/unsure'), person('unsure', true)))
    await assertSucceeds(setDoc(doc(as('unsure', true), 'users/unsure'), person('unsure', true)))
  })

  it('can see they have no role, and cannot give themselves one', async () => {
    const db = as('shopper')
    await assertSucceeds(getDoc(doc(db, 'staff/shopper')))
    await assertFails(setDoc(doc(db, 'staff/shopper'), staff('shopper', 'owner')))
    await assertFails(getDocs(collection(db, 'staff')))
  })
})

describe('the owner', () => {
  it('is the only one, and cannot be changed from an app', async () => {
    const db = as('owner')
    await assertSucceeds(getDoc(doc(db, 'staff/owner')))
    await assertFails(setDoc(doc(db, 'staff/shopper'), staff('shopper', 'owner')))
    await assertFails(updateDoc(doc(db, 'staff/owner'), { role: 'support' }))
    await assertFails(deleteDoc(doc(db, 'staff/owner')))
  })
})
