import type { Look } from './look'
import type { Site } from './model'

export interface Theme
  extends Pick<Site, 'colour' | 'darkColour'>, Pick<Look, 'font' | 'shape' | 'header' | 'footer'> {
  name: string
}

/** Combinations to start from. They change nothing else, so names and logos are safe. */
export const THEMES: Theme[] = [
  { name: 'Ocean', colour: '#1a5fbe', darkColour: '#0d1b2a', font: 'arial', shape: 'round', header: 'classic', footer: 'dark' },
  { name: 'Forest', colour: '#1f6f4a', darkColour: '#10261c', font: 'modern', shape: 'soft', header: 'classic', footer: 'dark' },
  { name: 'Plum', colour: '#7a1f5c', darkColour: '#2a0d20', font: 'classic', shape: 'soft', header: 'centred', footer: 'light' },
  { name: 'Graphite', colour: '#333f4d', darkColour: '#12161c', font: 'modern', shape: 'square', header: 'centred', footer: 'simple' },
  { name: 'Sunset', colour: '#b4510b', darkColour: '#2b1608', font: 'friendly', shape: 'round', header: 'coloured', footer: 'light' },
  { name: 'Lagoon', colour: '#0f766e', darkColour: '#0b2423', font: 'friendly', shape: 'round', header: 'coloured', footer: 'dark' },
]
