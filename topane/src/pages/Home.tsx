import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CalendarXIcon, CaretRightIcon, CheckIcon, ClockIcon, ImageBrokenIcon, MagnifyingGlassIcon, MapPinIcon, StarIcon,
  UsersThreeIcon, XIcon,
} from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { Stadium, scrollToSheet } from '../three/Stadium'
import { DateStrip } from '../components/DateStrip'
import { Button, EmptyState, ErrorState, LoadingNote, Rating, Skeleton, StatusTag, Title } from '../components/ui'
import { usePitches } from '../hooks/usePlaces'
import { dataSource } from '../data/places'
import { firstFree } from '../data/slots'
import type { Pitch } from '../data/types'
import { CITY_CENTRE, distanceKm } from '../lib/format'
import { nextDays, pickDate, todayISO } from '../lib/dates'
import { useStore } from '../state/store'
import { useI18n, type Key } from '../i18n'

type Row = Pitch & { km: number; next: number | null }
type Sort = 'near' | 'price' | 'rating'

const SORTS: { id: Sort; label: Key }[] = [
  { id: 'near', label: 'sort.near' },
  { id: 'price', label: 'sort.price' },
  { id: 'rating', label: 'sort.rating' },
]

const byRating = (a: Row, b: Row) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviewCount - a.reviewCount

/**
 * Task 1 starts here: the Home tab. The 10 Dec layout: a floodlit stadium behind the first screen,
 * with the title and search over it; the camera drops to the pitch as you scroll, then the sheet
 * rises with a day, sort chips, a row of top-rated pitches and every pitch as a photo card.
 */
export default function Home() {
  const { t, shortDate, hour } = useI18n()
  const [params, setParams] = useSearchParams()
  const days = useMemo(() => nextDays(7), [])
  const date = pickDate(params.get('date'), days)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('near')
  const { state, retry, useSample } = usePitches(params.get('demo') === 'error')
  const { booking, confirmedCount } = useStore()

  const setDate = (d: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (d === days[0]) next.delete('date')
        else next.set('date', d)
        next.delete('demo')
        return next
      },
      { replace: true },
    )

  const mine = booking ? { pitchId: booking.pitch.id, date: booking.date, hour: booking.hour } : null

  const rows: Row[] = useMemo(() => {
    if (state.status !== 'ready') return []
    return state.data.map((p) => ({ ...p, km: distanceKm(CITY_CENTRE, p.location), next: firstFree(p, date, mine) }))
  }, [state, date, booking])

  const q = query.trim().toLowerCase()
  const shown = useMemo(() => {
    const list = q ? rows.filter((r) => `${r.name} ${r.area} ${r.address}`.toLowerCase().includes(q)) : [...rows]
    if (sort === 'near') list.sort((a, b) => a.km - b.km)
    if (sort === 'price') list.sort((a, b) => a.pricePerHour - b.pricePerHour || a.km - b.km)
    if (sort === 'rating') list.sort(byRating)
    return list
  }, [rows, q, sort])
  const top = useMemo(() => rows.filter((r) => (r.rating ?? 0) >= 4.5).sort(byRating).slice(0, 6), [rows])
  const freeCount = shown.filter((r) => r.next !== null).length

  const upcoming = booking && booking.date >= todayISO()
  const sheet = useRef<HTMLDivElement>(null)

  return (
    <Page title={t('home.pageTitle')} nav wide>
      <Stadium
        sheetRef={sheet}
        peek={state.status === 'ready' ? t('hero.peek', { n: shown.length }) : t('home.all')}
        hero={
          <>
            {upcoming && (
              <Link
                to="/lineup"
                className="mb-auto flex min-h-14 items-center gap-3 rounded-lg bg-panel px-4 py-3 shadow-raised ring-1 ring-transparent hover:ring-line"
              >
                <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-kit text-on-kit">
                  <UsersThreeIcon size={22} weight="fill" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {t('banner.title', { date: shortDate(booking.date), time: hour(booking.hour) })}
                  </span>
                  <span className="block truncate text-small text-muted">
                    {t('banner.sub', { pitch: booking.pitch.name, n: confirmedCount })}
                  </span>
                </span>
                <span className="shrink-0 text-small font-semibold max-sm:sr-only">{t('banner.open')}</span>
                <CaretRightIcon aria-hidden size={20} weight="bold" className="shrink-0 rtl:-scale-x-100" />
              </Link>
            )}

            <div className="relative isolate">
              {/* A soft dark fade behind the words only, so the pitch lines never run through them. */}
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-x-6 -inset-y-3 -z-10 rounded-[3rem] bg-base/80 blur-2xl"
              />
              <Title>{t('home.title')}</Title>
              <p className="mt-2 max-w-[44ch]">{t('hero.sub')}</p>
              <p className="mt-2 flex items-center gap-1.5 text-small text-muted">
                <MapPinIcon aria-hidden size={16} weight="fill" className="shrink-0" />
                {t('home.where')}
              </p>
            </div>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                scrollToSheet(sheet.current)
              }}
              className="flex w-full max-w-xl gap-2"
            >
              <div className="min-w-0 flex-1">
                <SearchField value={query} onChange={setQuery} />
              </div>
              <Button type="submit">{t('hero.search')}</Button>
            </form>
          </>
        }
      >
      <div className="flex flex-col gap-4 pt-2 md:max-w-2xl">
        <DateStrip days={days} value={date} onChange={setDate} />
      </div>

      {state.status === 'loading' && <CardsSkeleton />}

      {state.status === 'error' && (
        <div className="mt-6">
          <ErrorState
            title={t('pitches.errTitle')}
            action={
              <>
                <Button onClick={retry}>{t('tryAgain')}</Button>
                <Button variant="secondary" onClick={useSample}>{t('pitches.useSample')}</Button>
              </>
            }
          >
            {t('pitches.errBody')}
          </ErrorState>
        </div>
      )}

      {state.status === 'ready' && (
        <>
          {!q && top.length > 0 && (
            <section aria-labelledby="top-rated" className="mt-8">
              <h2 id="top-rated" className="text-heading font-semibold">{t('home.topRated')}</h2>
              <ul className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
                {top.map((r) => (
                  <li key={r.id} className="w-64 shrink-0 snap-start sm:w-72">
                    <PitchCard row={r} date={date} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="all-pitches" className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
              <div>
                <h2 id="all-pitches" className="text-heading font-semibold">{t('home.all')}</h2>
                <p aria-live="polite" className="text-small text-muted">
                  {shown.length === 0
                    ? t('home.none')
                    : t(shown.length === 1 ? 'home.countOne' : 'home.count', { n: shown.length, free: freeCount, date: shortDate(date) })}
                </p>
              </div>
              <SortChips value={sort} onChange={setSort} />
            </div>

            {shown.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={MagnifyingGlassIcon}
                  title={t('search.emptyTitle', { q: query.trim() })}
                  action={<Button variant="secondary" onClick={() => setQuery('')}>{t('search.clear')}</Button>}
                >
                  {t('search.emptyBody')}
                </EmptyState>
              </div>
            ) : (
              <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((r) => (
                  <li key={r.id}>
                    <PitchCard row={r} date={date} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 text-small text-muted">{t(dataSource() === 'google' ? 'source.google' : 'source.maps')}</p>
          </section>
        </>
      )}
      </Stadium>
    </Page>
  )
}

export function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useI18n()
  return (
    <div className="relative">
      <label htmlFor="pitch-search" className="sr-only">{t('search.label')}</label>
      <MagnifyingGlassIcon aria-hidden size={20} weight="bold" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
      <input
        id="pitch-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('search.placeholder')}
        autoComplete="off"
        className="min-h-12 w-full rounded-full border border-line bg-panel ps-12 pe-12 text-body shadow-raised placeholder:text-muted focus:border-ink focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t('search.clear')}
          className="absolute end-1 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full hover:bg-base"
        >
          <XIcon aria-hidden size={20} weight="bold" />
        </button>
      )}
    </div>
  )
}

/** Sort chips: the chosen one is inverted and ticked, so it never depends on colour. */
function SortChips({ value, onChange }: { value: Sort; onChange: (s: Sort) => void }) {
  const { t } = useI18n()
  return (
    <div role="group" aria-label={t('home.sortLabel')} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
      {SORTS.map((s) => {
        const on = s.id === value
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(s.id)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-semibold transition-colors duration-150 active:scale-[.97] ${
              on ? 'bg-ink text-base' : 'bg-raised ring-1 ring-transparent hover:ring-line'
            }`}
          >
            {on && <CheckIcon aria-hidden size={16} weight="bold" />}
            {t(s.label)}
          </button>
        )
      })}
    </div>
  )
}

/** "Next free 19:00" or "Fully booked this day": an icon and words, never colour alone. */
export function FreeTag({ next }: { next: number | null }) {
  const { t, hour } = useI18n()
  return next !== null ? (
    <StatusTag tone="neutral" icon={ClockIcon} className="!text-ink">{t('row.nextFree', { time: hour(next) })}</StatusTag>
  ) : (
    <StatusTag tone="neutral" icon={CalendarXIcon}>{t('row.full')}</StatusTag>
  )
}

/** The photo card used on Home: photo first, then name and rating, place, and price. */
function PitchCard({ row, date }: { row: Row; date: string }) {
  const { t, iqd, km, hour } = useI18n()
  const [broken, setBroken] = useState(false)
  const photo = row.photos[0]
  return (
    <Link
      to={`/pitch/${encodeURIComponent(row.id)}?date=${date}`}
      className="group block rounded-lg focus-visible:outline-offset-4"
    >
      <span className="relative block aspect-[16/10] overflow-hidden rounded-lg bg-panel">
        {photo && !broken ? (
          <img
            src={photo.src}
            alt=""
            loading="lazy"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <span aria-hidden className="flex h-full items-center justify-center text-muted">
            <ImageBrokenIcon size={32} weight="duotone" />
          </span>
        )}
        <span className="absolute start-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-veil px-3 py-1 text-small font-semibold">
          {row.next !== null ? (
            <>
              <ClockIcon aria-hidden size={16} weight="fill" />
              {t('row.nextFree', { time: hour(row.next) })}
            </>
          ) : (
            <>
              <CalendarXIcon aria-hidden size={16} weight="fill" />
              {t('row.full')}
            </>
          )}
        </span>
      </span>
      <span className="mt-2 flex items-start justify-between gap-3">
        <span className="min-w-0 font-semibold leading-snug">{row.name}</span>
        {row.rating !== null ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-small" aria-label={t('rating.aria', { v: row.rating.toFixed(1), n: row.reviewCount })}>
            <StarIcon aria-hidden size={16} weight="fill" />
            <span className="font-semibold">{row.rating.toFixed(1)}</span>
            <span className="text-muted">({row.reviewCount})</span>
          </span>
        ) : (
          <Rating value={null} count={0} />
        )}
      </span>
      <span className="block text-small text-muted">
        <bdi>{row.area}</bdi>{t('listSep')}{km(row.km)}
      </span>
      <span className="mt-0.5 block text-small">
        <span className="font-semibold">{iqd(row.pricePerHour)}</span> <span className="text-muted">{t('perHour')}</span>
      </span>
    </Link>
  )
}

function CardsSkeleton() {
  const { t } = useI18n()
  return (
    <div className="mt-8">
      <LoadingNote>{t('home.loading')}</LoadingNote>
      <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex flex-col gap-2">
            <Skeleton className="aspect-[16/10] w-full !rounded-lg" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </li>
        ))}
      </ul>
    </div>
  )
}
