import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { CaretLeftIcon, CaretRightIcon, ImageBrokenIcon } from '@phosphor-icons/react'
import type { Photo } from '../data/types'
import { useI18n } from '../i18n'

/**
 * Swipe, arrow buttons or arrow keys. Shows where you are ("2 of 4") and who took the photo.
 * The photo strip keeps left-to-right order in every language, like a photo roll,
 * so the arrows and swipes behave the same everywhere.
 */
export function Gallery({
  photos,
  name,
  fromMaps,
  bleed = false,
}: {
  photos: Photo[]
  name: string
  /** Photos saved from Google Maps: credited to Google Maps, with a link to the place. */
  fromMaps: boolean
  /** Edge to edge on phones, like the top of a store page in a delivery app. */
  bleed?: boolean
}) {
  const { t } = useI18n()
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [broken, setBroken] = useState<Record<number, boolean>>({})

  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const go = (i: number) => {
    const el = track.current
    if (!el) return
    const n = Math.max(0, Math.min(photos.length - 1, i))
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' })
    setIndex(n)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1) }
  }

  if (photos.length === 0) {
    return (
      <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-divider text-muted">
        <ImageBrokenIcon aria-hidden size={32} weight="duotone" />
        <p>{t('gal.none')}</p>
      </div>
    )
  }

  const current = photos[index]
  const altFor = (_p: Photo, i: number) => t('gal.googleAlt', { i: i + 1, name })
  const arrow =
    'absolute top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-panel text-ink shadow-raised ring-1 ring-line transition-opacity disabled:opacity-0'

  return (
    <section aria-roledescription="carousel" aria-label={t('gal.aria', { name })} onKeyDown={onKey} className={bleed ? 'max-sm:-mx-4' : ''}>
      <div className="relative" dir="ltr">
        <div
          ref={track}
          tabIndex={0}
          aria-label={t('gal.track', { i: index + 1, n: photos.length })}
          className={`no-scrollbar flex aspect-[16/10] snap-x snap-mandatory overflow-x-auto rounded-lg bg-panel ${bleed ? 'max-sm:rounded-none' : ''}`}
        >
          {photos.map((p, i) => (
            <figure
              key={p.src}
              role="group"
              aria-roledescription="slide"
              aria-label={t('gal.count', { i: i + 1, n: photos.length })}
              className="h-full w-full shrink-0 snap-center"
            >
              {broken[i] ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
                  <ImageBrokenIcon aria-hidden size={32} weight="duotone" />
                  <span>{t('gal.broken')}</span>
                </div>
              ) : (
                <img
                  src={p.src}
                  alt={altFor(p, i)}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  onError={() => setBroken((b) => ({ ...b, [i]: true }))}
                  className="h-full w-full object-cover"
                />
              )}
            </figure>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button type="button" aria-label={t('gal.prev')} disabled={index === 0} onClick={() => go(index - 1)} className={`${arrow} left-3`}>
              <CaretLeftIcon aria-hidden size={22} weight="bold" />
            </button>
            <button type="button" aria-label={t('gal.next')} disabled={index === photos.length - 1} onClick={() => go(index + 1)} className={`${arrow} right-3`}>
              <CaretRightIcon aria-hidden size={22} weight="bold" />
            </button>
            <span aria-hidden className="absolute bottom-3 right-3 rounded-full bg-veil px-3 py-1 text-small font-semibold">
              {t('gal.count', { i: index + 1, n: photos.length })}
            </span>
          </>
        )}
      </div>
      <p className={`mt-2 text-small text-muted ${bleed ? 'max-sm:px-4' : ''}`}>
        {fromMaps ? (
          current?.credit?.url ? (
            <a href={current.credit.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {t('gal.maps')}
            </a>
          ) : (
            t('gal.maps')
          )
        ) : current?.credit ? (
          current.credit.url ? (
            <a href={current.credit.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {t('gal.by', { name: current.credit.name })}
            </a>
          ) : (
            t('gal.by', { name: current.credit.name })
          )
        ) : (
          t('gal.google')
        )}
      </p>
    </section>
  )
}
