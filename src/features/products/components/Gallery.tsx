import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { ProductImage } from '@/components/ui/ProductImage'

const arrow =
  'absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white transition-colors hover:border-brand hover:text-brand'

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0)
  const step = (by: number) => setIndex((index + by + images.length) % images.length)
  const several = images.length > 1

  return (
    <div>
      <div className="relative aspect-square rounded-2xl bg-surface p-8">
        <ProductImage
          src={images[index]}
          alt={several ? `${title}, image ${index + 1} of ${images.length}` : title}
          className="size-full"
        />
        {several && (
          <>
            <button type="button" aria-label="Previous image" onClick={() => step(-1)} className={`${arrow} left-3`}>
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button type="button" aria-label="Next image" onClick={() => step(1)} className={`${arrow} right-3`}>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </>
        )}
      </div>
      {several && (
        <ul className="mt-3 flex flex-wrap gap-3">
          {images.map((image, position) => (
            <li key={image}>
              <button
                type="button"
                aria-label={`Show image ${position + 1}`}
                aria-current={position === index}
                onClick={() => setIndex(position)}
                className={`size-18 rounded-lg border-2 bg-surface p-1.5 transition-colors ${
                  position === index ? 'border-brand' : 'border-transparent hover:border-line'
                }`}
              >
                <ProductImage src={image} alt="" className="size-full" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
