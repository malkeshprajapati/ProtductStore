import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { ProductImage } from '@/components/ui/ProductImage'
import { useRegion } from '@/features/region/useRegion'

const arrow =
  'absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white shadow-card transition-colors hover:text-brand'

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const { t } = useRegion()
  const [index, setIndex] = useState(0)
  const step = (by: number) => setIndex((index + by + images.length) % images.length)
  const several = images.length > 1

  return (
    <div>
      <div className="relative aspect-square rounded-3xl bg-surface p-8 sm:p-12">
        <ProductImage
          src={images[index]}
          alt={several ? t('imageOf', { title, n: index + 1, total: images.length }) : title}
          className="size-full"
        />
        {several && (
          <>
            <button type="button" aria-label={t('previousImage')} onClick={() => step(-1)} className={`${arrow} start-3`}>
              <ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden />
            </button>
            <button type="button" aria-label={t('nextImage')} onClick={() => step(1)} className={`${arrow} end-3`}>
              <ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden />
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
                aria-label={t('showImage', { n: position + 1 })}
                aria-current={position === index}
                onClick={() => setIndex(position)}
                className={`size-20 rounded-xl border-2 bg-surface p-1.5 transition-colors ${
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
