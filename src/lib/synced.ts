import { loadPersonal, savePersonal, type PersonalKind } from './firebase'
import type { createPersisted } from './persisted'
import { getSession, subscribeToSession } from './session'

interface Options<T> {
  value: ReturnType<typeof createPersisted<T>>
  /** The collection holding one record per account. */
  collection: PersonalKind
  parse: (data: unknown) => T
  empty: T
  isEmpty: (value: T) => boolean
  /** Combines what the account had with what was chosen here before that arrived. */
  merge: (theirs: T, ours: T) => T
  /** Whether it stays in the browser after logging out. */
  keep?: boolean
}

/** Whose value this browser holds, and whether the account has yet to get it. */
interface State {
  owner?: string
  unsaved?: boolean
}

/** Makes a value kept in this browser follow the signed-in person to their other devices. */
export function syncPersonal<T extends object>(options: Options<T>) {
  const { value, collection, parse, empty, isEmpty, merge, keep } = options
  const KEY = `store.${collection}.sync`
  const readState = (): State => {
    try {
      return (JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null) ?? {}
    } catch {
      return {}
    }
  }
  const writeState = (state: State) => localStorage.setItem(KEY, JSON.stringify(state))

  let timer = 0
  let pulledAt = 0
  let ready = false
  let saving = Promise.resolve()

  function push() {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      const owner = getSession()?.user.id
      if (!owner || !ready) return
      const sent = value.get()
      saving = saving.then(async () => {
        try {
          await savePersonal(collection, owner, sent)
          if (value.get() === sent && getSession()?.user.id === owner) writeState({ owner })
        } catch {
          // Still marked as unsaved, so the next change or visit tries again.
        }
      })
    }, 400)
  }

  async function pull() {
    const owner = getSession()?.user.id
    if (!owner) return
    pulledAt = Date.now()
    let state = readState()
    // Left by someone else who used this browser.
    if (state.owner && state.owner !== owner) {
      value.set(empty, 'sync')
      state = { owner }
      writeState(state)
    }
    const returning = state.owner === owner && state.unsaved
    try {
      const data = await loadPersonal(collection, owner)
      if (getSession()?.user.id !== owner) return
      const first = !ready
      ready = true
      if (returning) return push()
      const ours = value.get()
      if (!data) {
        if (!isEmpty(ours)) push()
        else writeState({ owner })
      } else if (readState().unsaved) {
        if (first) value.set(merge(parse(data), ours), 'sync')
        push()
      } else {
        value.set(parse(data), 'sync')
        writeState({ owner })
      }
    } catch {
      // Offline: keep what is here, and try again on the next visit to the page.
      pulledAt = 0
    }
  }

  const stops = [
    value.onChange(() => {
      const owner = getSession()?.user.id
      // Without an owner it was chosen before logging in, and goes to whoever does.
      writeState({ owner, unsaved: true })
      if (owner) push()
    }),
    subscribeToSession(() => {
      const owner = getSession()?.user.id
      if (owner && owner === readState().owner && ready) return
      ready = false
      if (owner) void pull()
      else {
        window.clearTimeout(timer)
        if (!keep) value.set(empty, 'sync')
        localStorage.removeItem(KEY)
      }
    }),
  ]
  const onVisible = () => {
    if (document.visibilityState === 'visible' && Date.now() - pulledAt > 60_000) void pull()
  }
  document.addEventListener('visibilitychange', onVisible)
  void pull()
  return () => {
    stops.forEach((stop) => stop())
    document.removeEventListener('visibilitychange', onVisible)
  }
}
