import { createPersisted } from '@/lib/persisted'
import { HEADERS, oneOf, SHAPES, type Look } from './look'

/** What this browser last saw, so that the loading outline has the same form. */
export const lastLook = createPersisted<Pick<Look, 'header' | 'shape'>>('store.look', (value) => {
  const { header, shape } = (value ?? {}) as Partial<Look>
  return {
    header: oneOf(HEADERS, header) ? header : 'classic',
    shape: oneOf(SHAPES, shape) ? shape : 'round',
  }
})
