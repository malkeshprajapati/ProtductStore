import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useRegion } from '@/features/region/useRegion'
import type { HomeItem } from './model'
import { SmartLink } from './SmartLink'

const SHOWN_FOR = 6000
const control =
  'grid size-9 place-items-center rounded-full bg-ink/60 text-white outline-white transition-colors hover:bg-ink'

const prefersStill = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function Slide({ slide, first }: { slide: HomeItem; first: boolean }) {
  const { title, text, button, link, image } = slide
  return (
    <div className="relative flex h-full min-h-88 items-center overflow-hidden bg-linear-120 from-ink to-brand p-6 pb-20 text-white sm:min-h-96 sm:px-14 sm:py-16">
      {image && (
        <>
          <img
            src={image}
            alt=""
            loading={first ? 'eager' : 'lazy'}
            className="absolute inset-0 size-full object-cover"
          />
          {/* Keeps the words readable on any picture. */}
          <span className="absolute inset-0 bg-linear-90 from-ink/85 via-ink/65 to-ink/25 rtl:bg-linear-270" />
        </>
      )}
      <div className="relative max-w-lg min-w-0">
        <h2 className="text-3xl leading-tight font-bold text-balance break-words sm:text-5xl">
          {title}
        </h2>
        {text && <p className="mt-4 text-lg break-words text-white/90">{text}</p>}
        {button && link && (
          <SmartLink
            to={link}
            className="mt-7 inline-flex min-h-11 items-center rounded-full bg-white px-6 py-2 text-sm font-bold text-brand outline-white transition-colors hover:bg-brand-soft"
          >
            {button}
          </SmartLink>
        )}
      </div>
    </div>
  )
}

/** Banners that take turns. They can be swiped, and stop for anyone who is reading one. */
export function Slides({ slides }: { slides: HomeItem[] }) {
  const { t } = useRegion()
  const list = useRef<HTMLUListElement>(null)
  const settle = useRef(0)
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(() => !prefersStill())
  const [busy, setBusy] = useState(false)
  const several = slides.length > 1
  const current = Math.min(at, slides.length - 1)

  const show = (index: number) => {
    const next = (index + slides.length) % slides.length
    const [first, target] = [list.current?.children[0], list.current?.children[next]]
    if (first && target) {
      // Counts backwards where text runs from the right.
      const left = target.getBoundingClientRect().left - first.getBoundingClientRect().left
      list.current!.scrollTo?.({ left, behavior: prefersStill() ? 'auto' : 'smooth' })
    }
    setAt(next)
  }

  useEffect(() => {
    if (!several || !playing || busy) return
    const timer = setTimeout(() => show(current + 1), SHOWN_FOR)
    return () => clearTimeout(timer)
  })
  useEffect(() => () => clearTimeout(settle.current), [])

  /** After a swipe, finds the slide it stopped at. */
  const onScroll = () => {
    clearTimeout(settle.current)
    settle.current = window.setTimeout(() => {
      const box = list.current?.getBoundingClientRect()
      if (!box) return
      const distances = [...list.current!.children].map((it) =>
        Math.abs(it.getBoundingClientRect().left - box.left),
      )
      setAt(distances.indexOf(Math.min(...distances)))
    }, 120)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('banners')}
      className="relative overflow-hidden rounded-3xl"
      onMouseEnter={() => setBusy(true)}
      onMouseLeave={() => setBusy(false)}
      onFocus={() => setBusy(true)}
      onBlur={() => setBusy(false)}
    >
      <ul
        ref={list}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {slides.map((slide, index) => (
          <li
            key={slide.id}
            // The others are out of sight, so they are out of reach too.
            inert={index !== current}
            className="w-full shrink-0 snap-start snap-always"
          >
            <Slide slide={slide} first={index === 0} />
          </li>
        ))}
      </ul>
      {several && (
        <div className="absolute inset-x-6 bottom-5 flex items-center gap-2 sm:inset-x-14">
          <div className="me-auto flex">
            {slides.map(({ id }, index) => (
              <button
                key={id}
                type="button"
                aria-label={t('showBanner', { n: index + 1 })}
                aria-current={index === current}
                onClick={() => show(index)}
                className="group grid h-9 min-w-6 place-items-center outline-white"
              >
                <span
                  className={`h-2 rounded-full transition-all ${
                    index === current ? 'w-6 bg-white' : 'w-2 bg-white/60 group-hover:bg-white'
                  }`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={t(playing ? 'pauseBanners' : 'playBanners')}
            onClick={() => setPlaying(!playing)}
            className={control}
          >
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          </button>
          <button type="button" aria-label={t('previousBanner')} onClick={() => show(current - 1)} className={control}>
            <ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden />
          </button>
          <button type="button" aria-label={t('nextBanner')} onClick={() => show(current + 1)} className={control}>
            <ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden />
          </button>
        </div>
      )}
    </section>
  )
}
