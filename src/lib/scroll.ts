import type { Location } from 'react-router'

/**
 * Where to remember how far a page was scrolled. Every address typed or opened from outside has the
 * key "default", so without its path one page would open at the position of another.
 */
export const scrollKey = ({ key, pathname, search }: Location) =>
  key === 'default' ? pathname + search : key
