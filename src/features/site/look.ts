export const FONT_IDS = ['arial', 'modern', 'friendly', 'classic'] as const
export type FontId = (typeof FONT_IDS)[number]
export const SHAPES = ['round', 'soft', 'square'] as const
export type Shape = (typeof SHAPES)[number]
export const HEADERS = ['classic', 'centred', 'coloured'] as const
export type HeaderStyle = (typeof HEADERS)[number]
export const FOOTERS = ['dark', 'light', 'simple'] as const
export type FooterStyle = (typeof FOOTERS)[number]

/** The finer points of how the store looks. Pictures are an address or data; empty for none. */
export interface Look {
  /** In the browser tab and on a phone's home screen. Empty shows the logo. */
  icon: string
  /** For dark backgrounds. Without it the logo is put on white. */
  darkLogo: string
  font: FontId
  shape: Shape
  header: HeaderStyle
  footer: FooterStyle
  loginImage: string
  /** Shown where a link to the store is shared. Empty uses the name and tagline. */
  shareTitle: string
  shareText: string
  shareImage: string
}

export const DEFAULT_LOOK: Look = {
  icon: '',
  darkLogo: '',
  font: 'arial',
  shape: 'round',
  header: 'classic',
  footer: 'dark',
  loginImage: '',
  shareTitle: '',
  shareText: '',
  shareImage: '',
}

interface Font {
  label: string
  /** For the CSS. Each has partners for the languages it lacks. */
  family: string
  /** Fetches it. A browser then downloads only the alphabets on the page. */
  load?: () => Promise<unknown>
}
export const FONTS: Record<FontId, Font> = {
  arial: { label: 'Arial', family: 'Arial, Helvetica, sans-serif' },
  modern: {
    label: 'Modern (Inter)',
    family:
      "'Inter Variable', 'Noto Sans Arabic Variable', 'Noto Sans Devanagari Variable', Arial, sans-serif",
    load: () =>
      Promise.all([
        import('@fontsource-variable/inter/index.css'),
        import('@fontsource-variable/noto-sans-arabic/index.css'),
        import('@fontsource-variable/noto-sans-devanagari/index.css'),
      ]),
  },
  friendly: {
    label: 'Friendly (Poppins)',
    family: "Poppins, 'Cairo Variable', Arial, sans-serif",
    load: () =>
      Promise.all([
        import('@fontsource/poppins/400.css'),
        import('@fontsource/poppins/700.css'),
        import('@fontsource-variable/cairo/index.css'),
      ]),
  },
  classic: {
    label: 'Classic (Noto Serif)',
    family:
      "'Noto Serif Variable', 'Noto Naskh Arabic Variable', 'Noto Serif Devanagari Variable', Georgia, serif",
    load: () =>
      Promise.all([
        import('@fontsource-variable/noto-serif/index.css'),
        import('@fontsource-variable/noto-naskh-arabic/index.css'),
        import('@fontsource-variable/noto-serif-devanagari/index.css'),
      ]),
  },
}

const SAMPLES: Record<string, string> = { ar: 'ع', hi: 'अ' }

/** Resolves when the font can be used, or after a moment on a slow connection. Never fails. */
export async function loadFont(id: FontId) {
  const { load, family } = FONTS[id]
  if (!load) return
  const ready = load().then(() => {
    const sample = SAMPLES[document.documentElement.lang] ?? 'a'
    return Promise.all(
      [400, 700].map((weight) => document.fonts?.load(`${weight} 1em ${family}`, sample)),
    )
  })
  const late = new Promise((resolve) => setTimeout(resolve, 1500))
  await Promise.race([ready, late]).catch(() => {})
}

// Buttons, large panels, cards, and small things.
const RADII: Record<Exclude<Shape, 'round'>, [string, string, string, string]> = {
  soft: ['0.75rem', '1rem', '0.75rem', '0.5rem'],
  square: ['2px', '2px', '2px', '2px'],
}

export type Variables = Record<`--${string}`, string>

/** The corners. Round ones are those of styles.css. */
export function shapeStyle(shape: Shape): Variables {
  if (shape === 'round') return {}
  const [pill, panel, card, small] = RADII[shape]
  return {
    '--radius-pill': pill,
    '--radius-3xl': panel,
    '--radius-2xl': card,
    '--radius-xl': small,
    '--radius-lg': small,
  }
}

export const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  (list as readonly unknown[]).includes(value)
