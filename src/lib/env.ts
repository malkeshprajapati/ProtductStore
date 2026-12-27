const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()

export const API_BASE_URL = (configured || 'https://dummyjson.com').replace(/\/+$/, '')

/** The public DummyJSON sandbox has a published demo account we can offer at sign-in. */
export const IS_DEMO_API = new URL(API_BASE_URL).hostname === 'dummyjson.com'
