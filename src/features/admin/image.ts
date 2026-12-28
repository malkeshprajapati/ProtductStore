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
export const LOGO = { sizes: [400, 300, 200], target: 60_000 }

/** Pictures of the home page: wide banners, and smaller tiles. */
export const BANNER = { sizes: [1400, 1200, 1000, 800], target: 130_000 }
export const TILE = { sizes: [800, 700, 600], target: 80_000 }

/** Shrinks an image file and returns it as a data URL. */
export async function readImage(
  file: File,
  { sizes, target } = { sizes: SIZES, target: TARGET },
): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  let result = ''
  for (const side of sizes) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of QUALITIES) {
      result = canvas.toDataURL('image/webp', quality)
      if (result.length <= target) break
    }
    if (result.length <= target) break
  }
  bitmap.close()
  return result
}
