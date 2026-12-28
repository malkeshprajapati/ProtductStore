import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Tests firestore.rules and the storage code against the local Firebase: `npm run test:rules`. */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['test-rules/**/*.test.ts'],
    env: { VITE_FIREBASE_EMULATOR: 'true' },
    // They share one local Firebase.
    fileParallelism: false,
    testTimeout: 15_000,
  },
})
