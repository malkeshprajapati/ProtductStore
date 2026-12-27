import { ImageOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

/** Image that falls back to a placeholder when the source is missing or broken. */
export function ProductImage({ src, alt, className = '', ...props }: ComponentProps<'img'>) {
  const [failedSrc, setFailedSrc] = useState<string>()

  if (!src || failedSrc === src) {
    return (
      <span role="img" aria-label={alt} className={`grid place-items-center text-muted ${className}`}>
        <ImageOff className="size-8" aria-hidden />
      </span>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
      className={`object-contain ${className}`}
      {...props}
    />
  )
}
