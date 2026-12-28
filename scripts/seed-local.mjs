// Adds test accounts and the starting catalogue to the Firebase on this computer. It cannot reach
// the real project.
import { createServer } from 'vite'

const PROJECT = 'demo-store'
const AUTH = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts`
const DATA = `http://127.0.0.1:8181/v1/projects/${PROJECT}/databases/(default)/documents`

async function send(url, method, body) {
  const response = await fetch(url, {
    method,
    // The local Firebase accepts this in place of an administrator's key.
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${url}: ${await response.text()}`)
}

const text = (stringValue) => ({ stringValue })

for (const [id, name, role] of [
  ['owner', 'Olivia Owner', 'owner'],
  ['shopper', 'Shay Shopper', null],
]) {
  const email = `${id}@example.com`
  await send(AUTH, 'POST', {
    localId: id,
    email,
    password: 'testing123',
    displayName: name,
    emailVerified: true,
  })
  await send(`${DATA}/users/${id}`, 'PATCH', {
    fields: {
      email: text(email),
      name: text(name),
      phone: text(''),
      verified: { booleanValue: true },
    },
  })
  if (role) {
    await send(`${DATA}/staff/${id}`, 'PATCH', {
      fields: { email: text(email), name: text(name), role: text(role) },
    })
  }
}
// The app's own code turns the demo catalogue into documents.
const vite = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})
const { createStore } = await vite.ssrLoadModule('/src/features/store/model.ts')
const { toDocuments } = await vite.ssrLoadModule('/src/features/store/documents.ts')
await vite.close()

const read = async (path) => (await fetch(`https://dummyjson.com/${path}`)).json()
const [{ products }, categories] = await Promise.all([
  read('products?limit=0'),
  read('products/categories'),
])
const store = createStore(
  products,
  categories.map(({ slug }) => slug),
)

const encode = (value) => {
  if (value === null) return { nullValue: null }
  if (typeof value === 'string') return { stringValue: value }
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value }
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } }
  return { mapValue: { fields: encodeFields(value) } }
}
const encodeFields = (data) =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, encode(value)]),
  )

const now = { timestampValue: new Date().toISOString() }
const writes = [...toDocuments({ ...store, lastOrder: 1000 }, new Map())].map(([path, data]) => ({
  update: {
    name: `projects/${PROJECT}/databases/(default)/documents/${path}`,
    fields: { ...encodeFields(data), updatedAt: now },
  },
}))
await send(`${DATA}:commit`, 'POST', { writes })

console.log(`Catalogue: ${products.length} products`)
console.log('Password testing123: owner@example.com in the store and /admin, shopper@example.com in the store')
