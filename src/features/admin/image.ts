/**
 * Images are saved with their product, which must stay under 1 MB in the database and is read by
 * every shopper, so they are kept small.
 */
const SIZES = [1000, 800, 600]
const QUALITIES = [0.85, 0.7, 0.55]
/** About 110 KB, in the characters of a data URL. */
const TARGET = 150_000
export const MAX_IMAGES_SIZE = 800_000

/** Everyone downloads the logo on their first visit, so it is smaller still. */
export const LOGO: PictureSize = { sizes: [400, 300, 200], target: 60_000 }

/** Pictures of the home page: wide banners, and smaller tiles. */
export const BANNER: PictureSize = { sizes: [1400, 1200, 1000, 800], target: 130_000 }
export const TILE: PictureSize = { sizes: [800, 700, 600], target: 80_000 }

/** For a browser tab and a phone's home screen: square, and see-through where it is not. */
export const ICON: PictureSize = { sizes: [256, 192], target: 60_000, ratio: 1, fit: 'contain', type: 'image/png' }
/** For the login page, beside the form. */
export const LOGIN: PictureSize = { sizes: [1200, 1000, 800], target: 130_000 }
/** What other websites show of a shared link. Not all of them can read WebP. */
export const SHARE: PictureSize = { sizes: [1200, 1000, 800], target: 130_000, ratio: 1200 / 630, type: 'image/jpeg' }

export interface PictureSize {
  /** The longest side, from the best to the smallest that will do. */
  sizes: number[]
  /** In characters of the data URL. */
  target: number
  /** Width to height. Left out, the picture keeps its own. */
  ratio?: number
  /** How to reach that ratio: cut off the edges, or leave room around it. */
  fit?: 'cover' | 'contain'
  type?: 'image/webp' | 'image/png' | 'image/jpeg'
}

/** Shrinks an image file and returns it as a data URL. */
export async function readImage(
  file: File,
  { sizes, target, ratio, fit, type = 'image/webp' }: PictureSize = { sizes: SIZES, target: TARGET },
): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  let result = ''
  for (const side of sizes) {
    const { width, height } = bitmap
    const shrink = Math.min(1, side / Math.max(width, height))
    canvas.width = Math.round(ratio ? side : width * shrink)
    canvas.height = Math.round(ratio ? side / ratio : height * shrink)
    const across = canvas.width / width
    const down = canvas.height / height
    const scale = fit === 'contain' ? Math.min(across, down) : Math.max(across, down)
    const context = canvas.getContext('2d')!
    if (type === 'image/jpeg') {
      // It has no see-through, which would come out black.
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(
      bitmap,
      (canvas.width - width * scale) / 2,
      (canvas.height - height * scale) / 2,
      width * scale,
      height * scale,
    )
    for (const quality of QUALITIES) {
      result = canvas.toDataURL(type, quality)
      if (result.length <= target) break
    }
    if (result.length <= target) break
  }
  bitmap.close()
  return result
}
