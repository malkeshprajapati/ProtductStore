import type { Area } from './account'

const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()

export const API_BASE_URL = (configured || 'https://dummyjson.com').replace(/\/+$/, '')

/** Set by `npm run dev:local`: use the Firebase on this computer, never the real project. */
export const IS_LOCAL_FIREBASE = import.meta.env.VITE_FIREBASE_EMULATOR === 'true'

/** Identifies the project. None of this is secret: firestore.rules decides who may do what. */
export const FIREBASE_CONFIG = IS_LOCAL_FIREBASE
  ? { apiKey: 'local', projectId: 'demo-store' }
  : {
      apiKey: 'AIzaSyA0byGGr0jBMa0699fhRaWCMwWwNkJjcKM',
      authDomain: 'e-commerce-7b9f5.firebaseapp.com',
      projectId: 'e-commerce-7b9f5',
      storageBucket: 'e-commerce-7b9f5.firebasestorage.app',
      messagingSenderId: '335420413433',
      appId: '1:335420413433:web:0ae1b5974eddb0324cd928',
    }

const site = (import.meta.env.VITE_SITE as string | undefined)?.trim().toLowerCase()

/** Which part this website opens, when the store and the admin panel are on two. Unset is both. */
export const SITE: Area | undefined = site === 'store' || site === 'admin' ? site : undefined

/** The part that is open now. Links between the two load the page afresh, so it never changes. */
export const AREA: Area =
  SITE ?? (/^\/admin(\/|$)/.test(window.location.pathname) ? 'admin' : 'store')

const store = (import.meta.env.VITE_STORE_URL as string | undefined)?.trim()

/** Where the admin panel's links to the store go. Unknown on an admin website not told of it. */
export const STORE_URL = store
  ? /^https?:\/\//i.test(store)
    ? store
    : `https://${store}`
  : SITE === 'admin'
    ? undefined
    : '/'

/** Offers everyone a way in without a password. See netlify/functions/demo-login.ts. */
export const HAS_DEMO = (import.meta.env.VITE_DEMO_LOGIN as string | undefined)?.trim() === 'true'
