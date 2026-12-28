import { FIREBASE_CONFIG, IS_LOCAL_FIREBASE } from '@/lib/env'
import type { DocumentData } from './documents'

/** A document as last read, with the time of its last change, which identifies its version. */
export interface Entry {
  data: DocumentData
  /** Seconds and nanoseconds. */
  at: [number, number]
}

export interface PublicCopy {
  entries: Map<string, Entry>
  /** When everything was last read afresh. */
  readAt: number
}

/**
 * Keeps this browser's copy of the catalogue between visits, so that each visit reads only what
 * changed. It holds nothing personal. Losing it is harmless.
 */
const NAME = `store-copy-${FIREBASE_CONFIG.projectId}`
const DAY = 24 * 60 * 60 * 1000

function run<T>(mode: IDBTransactionMode, work: (records: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const opening = indexedDB.open(NAME, 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore('copy')
    opening.onerror = () => reject(opening.error!)
    opening.onsuccess = () => {
      const database = opening.result
      const transaction = database.transaction('copy', mode)
      const request = work(transaction.objectStore('copy'))
      transaction.oncomplete = () => {
        database.close()
        resolve(request.result)
      }
      transaction.onabort = () => {
        database.close()
        reject(transaction.error ?? new Error('Could not keep a copy'))
      }
    }
  })
}

export async function loadCopy(): Promise<PublicCopy | null> {
  // The local Firebase starts again each time.
  if (IS_LOCAL_FIREBASE) return null
  try {
    const copy = await run<PublicCopy | undefined>('readonly', (records) => records.get('public'))
    return copy && Date.now() - copy.readAt < DAY ? copy : null
  } catch {
    return null
  }
}

export async function saveCopy(copy: PublicCopy) {
  if (IS_LOCAL_FIREBASE) return
  await run('readwrite', (records) => records.put(copy, 'public')).catch(() => {})
}
