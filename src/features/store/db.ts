import { FirebaseError } from 'firebase/app'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type DocumentSnapshot,
  type Query,
} from 'firebase/firestore/lite'
import { getCart } from '@/features/orders/cart'
import type { Coupon } from '@/features/orders/model'
import { db, isOwner } from '@/lib/firebase'
import { getSession } from '@/lib/session'
import { ACTIVITY_LIMIT } from './activity'
import { loadCopy, saveCopy, type Entry, type PublicCopy } from './cache'
import {
  compareDocuments,
  fromDocuments,
  toDocuments,
  type DocumentData,
  type Documents,
  type Positions,
} from './documents'
import type { StoreData } from './model'

/**
 * The store in Firestore. Pages see one StoreData, holding what the signed-in person may read; a
 * change to it becomes writes to just the documents that differ. See documents.ts for the layout.
 */
const PUBLIC = ['products', 'categories', 'settings']
const FRESH_FOR = 30_000
const CHECK_EVERY = 5 * 60_000

type Entries = Map<string, Entry>

function entryOf(snapshot: DocumentSnapshot): Entry {
  const { updatedAt, ...data } = snapshot.data() as DocumentData & { updatedAt: Timestamp }
  return { data, at: [updatedAt.seconds, updatedAt.nanoseconds] }
}

async function readAll(target: Query): Promise<[string, Entry][]> {
  const { docs } = await getDocs(target)
  return docs.map((it) => [it.ref.path, entryOf(it)])
}

async function readOne(path: string): Promise<[string, Entry][]> {
  const snapshot = await getDoc(doc(db, path))
  return snapshot.exists() ? [[path, entryOf(snapshot)]] : []
}

/** Reads only what changed since the newest document already held. */
function readNewer(kind: string, held: Entries) {
  let newest: Entry['at'] | undefined
  for (const [path, { at }] of held) {
    if (!path.startsWith(`${kind}/`)) continue
    if (!newest || at[0] > newest[0] || (at[0] === newest[0] && at[1] > newest[1])) newest = at
  }
  if (!newest) return readAll(collection(db, kind))
  // A change can become visible slightly after its time, so look again at the latest ones.
  const recent = Date.now() / 1000 - newest[0] < 60
  const since = new Timestamp(newest[0] - (recent ? 5 : 0), newest[1])
  return readAll(query(collection(db, kind), where('updatedAt', '>', since)))
}

const sameVersion = (a: Entry | undefined, b: Entry | undefined) =>
  a?.at[0] === b?.at[0] && a?.at[1] === b?.at[1]

// ——— What everyone may read ———

let copy: PublicCopy | null = null
let checkedAt = 0
let checking: Promise<boolean> | null = null

/** Brings the copy of the catalogue up to date. Resolves to whether anything changed. */
function checkPublic() {
  checking ??= (async () => {
    const current = copy ?? (await loadCopy()) ?? { entries: new Map(), readAt: Date.now() }
    const read = await Promise.all(PUBLIC.map((kind) => readNewer(kind, current.entries)))
    let changed = false
    for (const [path, entry] of read.flat()) {
      if (sameVersion(current.entries.get(path), entry)) continue
      current.entries.set(path, entry)
      changed = true
    }
    copy = current
    checkedAt = Date.now()
    if (changed) void saveCopy(current)
    return changed
  })().finally(() => {
    checking = null
  })
  return checking
}

async function publicEntries(fresh: boolean) {
  if (fresh || !copy || Date.now() - checkedAt > FRESH_FOR) await checkPublic()
  return copy!.entries
}

// ——— What depends on who is signed in. Kept in memory only. ———

let own: { userId: string; entries: Entries; readAt: number } | null = null

async function readOwn(userId: string, held: Entries): Promise<Entries> {
  const entries: Entries = new Map()
  const add = async (...parts: Promise<[string, Entry][]>[]) => {
    for (const [path, entry] of (await Promise.all(parts)).flat()) entries.set(path, entry)
  }
  const counter = readOne('counters/orders')

  if (await isOwner()) {
    for (const [path, entry] of held) if (path.startsWith('orders/')) entries.set(path, entry)
    await add(
      counter,
      readNewer('orders', held),
      ...['reviews', 'blocks', 'customers', 'drafts', 'coupons'].map((kind) =>
        readAll(collection(db, kind)),
      ),
      readAll(query(collection(db, 'activity'), orderBy('at', 'desc'), limit(ACTIVITY_LIMIT))),
    )
    return entries
  }

  const mine = (kind: string) =>
    readAll(query(collection(db, kind), where('userId', '==', userId)))
  await add(counter, mine('orders'), mine('reviews'), readOne(`blocks/${userId}`))
  // Shoppers cannot list coupons, only look up those they know.
  const codes = new Set([...entries.values()].flatMap(({ data }) => (data.coupon as string) || []))
  const { coupon } = getCart()
  if (coupon) codes.add(coupon)
  await add(...[...codes].map((code) => readOne(couponPath(code))))
  return entries
}

async function ownEntries(fresh: boolean): Promise<Entries> {
  const userId = getSession()?.user.id
  if (!userId) return new Map()
  if (own?.userId !== userId) own = null
  if (own && !fresh && Date.now() - own.readAt < FRESH_FOR) return own.entries
  const entries = await readOwn(userId, own?.entries ?? new Map())
  own = { userId, entries, readAt: Date.now() }
  return entries
}

// ——— Reading ———

const documentsOf = (entries: Entries): Documents =>
  new Map([...entries].map(([path, { data }]) => [path, data]))

/** The catalogue and settings, or null when the store has not been set up. */
export async function readCatalogue(): Promise<StoreData | null> {
  return fromDocuments(documentsOf(await publicEntries(false)))?.store ?? null
}

async function readEntries(fresh: boolean): Promise<Entries> {
  const [shared, personal] = await Promise.all([publicEntries(fresh), ownEntries(fresh)])
  return new Map([...shared, ...personal])
}

/** Everything the signed-in person may read, or null when the store has not been set up. */
export async function readStore(): Promise<StoreData | null> {
  return fromDocuments(documentsOf(await readEntries(false)))?.store ?? null
}

// A code with a slash could never be a document.
const couponPath = (code: string) => `coupons/${code.replaceAll('/', '_')}`

export async function readCoupon(code: string): Promise<Coupon | null> {
  const [found] = await readOne(couponPath(code))
  return found ? (found[1].data as unknown as Coupon) : null
}

// ——— Changing ———

/** Someone else changed one of the same documents first. */
class Conflict extends Error {}

/** Above this, a change is a bulk one by the owner, such as an import, and is written in parts. */
const ATOMIC_LIMIT = 100
const BATCH = 200
/** Firestore's own limit is 1 MiB. */
const MAX_DOCUMENT = 950_000

const stamp = (data: DocumentData) => ({ ...data, updatedAt: serverTimestamp() })

async function write(changes: Map<string, DocumentData | null>, known: Entries) {
  for (const data of changes.values()) {
    if (data && new Blob([JSON.stringify(data)]).size > MAX_DOCUMENT) {
      throw new Error('Too large to save. Use fewer or smaller images.')
    }
  }
  if (changes.size > ATOMIC_LIMIT) {
    const all = [...changes]
    for (let at = 0; at < all.length; at += BATCH) {
      const batch = writeBatch(db)
      for (const [path, data] of all.slice(at, at + BATCH)) {
        if (data) batch.set(doc(db, path), stamp(data))
        else batch.delete(doc(db, path))
      }
      await batch.commit()
    }
    return
  }
  await runTransaction(db, async (transaction) => {
    // The log is only added to, so nobody else can have changed an entry.
    const checked = [...changes.keys()].filter((path) => !path.startsWith('activity/'))
    const current = await Promise.all(checked.map((path) => transaction.get(doc(db, path))))
    current.forEach((snapshot, index) => {
      const now = snapshot.exists() ? entryOf(snapshot) : undefined
      if (!sameVersion(now, known.get(checked[index]!))) throw new Conflict()
    })
    for (const [path, data] of changes) {
      if (data) transaction.set(doc(db, path), stamp(data))
      else transaction.delete(doc(db, path))
    }
  })
}

const isConflict = (error: unknown) =>
  error instanceof Conflict ||
  (error instanceof FirebaseError && ['aborted', 'failed-precondition'].includes(error.code))

/**
 * Applies a change to the latest data, all of it or none of it. If someone else gets in first it
 * is applied again to what they left. `initial` is what to change when the store has not been set
 * up yet. If `change` throws, nothing is saved.
 */
export async function updateStore(
  change: (store: StoreData) => StoreData,
  initial: StoreData,
): Promise<StoreData> {
  for (let attempt = 1; ; attempt++) {
    const entries = await readEntries(true)
    const saved = fromDocuments(documentsOf(entries))
    const before = saved?.store ?? initial
    const positions: Positions = saved?.positions ?? new Map()
    const after = change(before)
    if (after === before && saved) return before
    const activity = after.activity.map((entry) =>
      entry.id ? entry : { ...entry, id: crypto.randomUUID() },
    )
    const changes = compareDocuments(
      saved ? toDocuments(before, positions) : new Map(),
      toDocuments({ ...after, activity }, positions),
    )
    try {
      if (changes.size > 0) await write(changes, entries)
    } catch (error) {
      if (!isConflict(error) || attempt === 6) throw error
      // Forget what turned out to be old, in case its replacement is not in a list of changes.
      for (const path of changes.keys()) {
        for (const [at, entry] of await readOne(path).catch(() => [])) {
          if (copy?.entries.has(at)) copy.entries.set(at, entry)
        }
      }
      continue
    }
    for (const [path, data] of changes) if (!data) own?.entries.delete(path)
    const result = await readEntries(true)
    channel?.postMessage('changed')
    return fromDocuments(documentsOf(result))!.store
  }
}

// ——— Hearing about changes ———

// One shared channel, because a channel never hears its own messages.
const channel =
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('product-store')

/** Calls back when another tab changes the data, or another device changes the catalogue. */
export function subscribeToStore(listener: () => void) {
  const forget = () => {
    checkedAt = 0
    if (own) own.readAt = 0
    listener()
  }
  const check = () => {
    if (document.visibilityState !== 'visible' || Date.now() - checkedAt < 60_000) return
    checkPublic().then(
      (changed) => changed && listener(),
      () => {},
    )
  }
  const timer = window.setInterval(check, CHECK_EVERY)
  channel?.addEventListener('message', forget)
  document.addEventListener('visibilitychange', check)
  return () => {
    window.clearInterval(timer)
    channel?.removeEventListener('message', forget)
    document.removeEventListener('visibilitychange', check)
  }
}
