import { createPersisted } from '@/lib/persisted'
import { BUILT_IN_SECTIONS, type SectionType } from './model'

/** The sections this browser last showed, so that the loading outline matches what will come. */
export const lastLayout = createPersisted<SectionType[]>('store.layout', (value) =>
  Array.isArray(value) && value.every((it) => typeof it === 'string')
    ? (value as SectionType[])
    : [...BUILT_IN_SECTIONS],
)
