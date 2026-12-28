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
