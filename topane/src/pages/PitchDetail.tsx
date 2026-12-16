import { useMemo } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowSquareOutIcon, CalendarXIcon, CaretDownIcon, CarIcon, CheckIcon, DropIcon, LightbulbIcon, MapPinIcon,
  ProhibitIcon, ShowerIcon, SoccerBallIcon, TShirtIcon, WarehouseIcon, type Icon,
} from '@phosphor-icons/react'
import { ActionBar, Page } from '../components/Layout'
import { DateStrip } from '../components/DateStrip'
import { Gallery } from '../components/Gallery'
import { Button, ButtonLink, EmptyState, ErrorState, LoadingNote, Rating, Skeleton, StatusTag, Title } from '../components/ui'
import { usePitch } from '../hooks/usePlaces'
import { groupSlots, slotsFor, type Slot } from '../data/slots'
import type { Amenity, Pitch } from '../data/types'
import { directionsUrl } from '../lib/format'
import { nextDays, pickDate } from '../lib/dates'
import { useStore } from '../state/store'
import { useI18n, type Key } from '../i18n'

const AMENITY: Record<Amenity, { label: Key; icon: Icon }> = {
  lights: { label: 'amen.lights', icon: LightbulbIcon },
  bibs: { label: 'amen.bibs', icon: TShirtIcon },
  parking: { label: 'amen.parking', icon: CarIcon },
  changing: { label: 'amen.changing', icon: ShowerIcon },
  indoor: { label: 'amen.indoor', icon: WarehouseIcon },
  water: { label: 'amen.water', icon: DropIcon },
}

const SURFACE: Record<string, Key> = {
  'artificial turf': 'surface.turf',
  'indoor court': 'surface.indoor',
  'premium turf': 'surface.premium',
  'natural grass': 'surface.grass',
}

/** Task 1, step 2: check the pitch and pick a time. */
export default function PitchDetail() {
  const { t, iqd, shortDate, slot: slotText } = useI18n()
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const days = useMemo(() => nextDays(7), [])
  const date = pickDate(params.get('date'), days)
  const hourParam = params.get('time')
  const fromMap = params.get('from') === 'map'
  const { state, retry } = usePitch(id)
  const { booking } = useStore()

  const back = fromMap
    ? { to: `/map?date=${date}`, label: t('backToMap') }
    : { to: `/?date=${date}`, label: t('backToPitches') }

  if (state.status === 'loading') {
    return (
      <Page title={t('pitch.loadingTitle')} back={back} wide>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Skeleton className="aspect-[16/10] w-full rounded-lg" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
          </div>
          <div className="flex flex-col gap-3">
            <LoadingNote>{t('pitch.loading')}</LoadingNote>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      </Page>
    )
  }

  if (state.status === 'error') {
    return (
      <Page title={t('pitch.errPageTitle')} back={back}>
        <div className="mt-8">
          <ErrorState title={t('pitch.errTitle')} action={<Button onClick={retry}>{t('tryAgain')}</Button>}>
            {t('pitch.errBody')}
          </ErrorState>
        </div>
      </Page>
    )
  }

  const pitch = state.data
  if (!pitch) {
    return (
      <Page title={t('pitch.notFoundPage')} back={back}>
        <div className="mt-8">
          <EmptyState icon={ProhibitIcon} title={t('pitch.notFoundTitle')} action={<ButtonLink to="/">{t('pitch.seeAll')}</ButtonLink>}>
            {t('pitch.notFoundBody')}
          </EmptyState>
        </div>
      </Page>
    )
  }

  const mine = booking ? { pitchId: booking.pitch.id, date: booking.date, hour: booking.hour } : null
  const slots = slotsFor(pitch, date, mine)
  const hour = hourParam !== null && slots.some((s) => s.status === 'free' && String(s.hour) === hourParam) ? Number(hourParam) : null
  const groups = groupSlots(slots)
  const anyFree = slots.some((s) => s.status === 'free')
  const nextDay = days[days.indexOf(date) + 1]

  const update = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) v === null ? next.delete(k) : next.set(k, v)
        return next
      },
      { replace: true },
    )

  return (
    <Page title={t('pitch.pageTitle', { name: pitch.name })} back={back} wide>
      <div className="grid grid-cols-1 gap-8 sm:mt-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-5">
          <Gallery photos={pitch.photos} name={pitch.name} fromMaps={pitch.source === 'maps'} bleed />
          <About pitch={pitch} />
        </div>

        <section aria-labelledby="pick-time" className="rounded-lg bg-panel p-4 ring-1 ring-divider max-sm:-mx-4 max-sm:rounded-none max-sm:ring-0 sm:p-5 lg:sticky lg:top-24 lg:self-start">
          <h2 id="pick-time" className="text-heading font-semibold">{t('pitch.pickTime')}</h2>
          <p className="mb-3 text-small text-muted">{t('pitch.pickTimeSub', { price: iqd(pitch.pricePerHour) })}</p>
          <DateStrip days={days} value={date} onChange={(d) => update({ date: d, time: null })} />

          <div className="mt-5">
            {!anyFree ? (
              <EmptyState
                icon={CalendarXIcon}
                title={t('pitch.noFreeTitle', { date: shortDate(date) })}
                action={
                  nextDay && (
                    <Button variant="secondary" onClick={() => update({ date: nextDay, time: null })}>
                      {t('pitch.seeDay', { date: shortDate(nextDay) })}
                    </Button>
                  )
                }
              >
                {t('pitch.noFreeBody')}
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-5">
                {groups.map((g) => (
                  <fieldset key={g.id}>
                    <legend className="mb-2 text-small font-semibold text-muted">{t(`slots.${g.id}`)}</legend>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {g.slots.map((s) => (
                        <SlotButton key={s.hour} slot={s} selected={s.hour === hour} onPick={() => update({ time: String(s.hour) })} />
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <ActionBar>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className={hour === null ? 'text-muted' : ''}>
            {hour === null ? (
              t('pitch.pickToContinue')
            ) : (
              <>
                <span className="font-semibold">{shortDate(date)}, {slotText(hour)}</span>
                <span className="text-muted">. {iqd(pitch.pricePerHour)}</span>
              </>
            )}
          </p>
          <Button
            disabled={hour === null}
            onClick={() =>
              navigate(`/pitch/${encodeURIComponent(pitch.id)}/review?date=${date}&time=${hour}${fromMap ? '&from=map' : ''}`)
            }
            className="sm:min-w-56"
          >
            {t('pitch.review')}
          </Button>
        </div>
      </ActionBar>
    </Page>
  )
}

function SlotButton({ slot, selected, onPick }: { slot: Slot; selected: boolean; onPick: () => void }) {
  const { t, hour, slot: slotText } = useI18n()
  if (slot.status !== 'free') {
    const yours = slot.status === 'yours'
    return (
      <button
        type="button"
        disabled
        aria-label={t(yours ? 'slot.ariaYours' : 'slot.ariaBooked', { range: slotText(slot.hour) })}
        className="flex min-h-14 cursor-not-allowed flex-col items-center justify-center rounded-lg border border-dashed border-line/60 text-muted"
      >
        <span className={yours ? 'font-semibold text-ink' : 'line-through'}>{hour(slot.hour)}</span>
        <span className="text-small">{t(yours ? 'slot.yours' : 'slot.booked')}</span>
      </button>
    )
  }
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={slotText(slot.hour)}
      onClick={onPick}
      className={`flex min-h-14 items-center justify-center gap-1.5 rounded-lg border font-semibold transition-[transform,background-color,border-color] duration-150 active:scale-95 ${
        selected ? 'border-ink bg-ink text-base' : 'border-line bg-base hover:border-ink'
      }`}
    >
      {selected && <CheckIcon aria-hidden size={18} weight="bold" />}
      {hour(slot.hour)}
    </button>
  )
}

function About({ pitch }: { pitch: Pitch }) {
  const { t, hour, weekdays, iqd } = useI18n()
  const todayIndex = (new Date().getDay() + 6) % 7 // Monday first
  const surfaceKey = SURFACE[pitch.surface.toLowerCase()]

  // The saved Erbil pitches keep the same hours every day, so they can be written in any language.
  // Google sends its own lines ("Monday: 16:00 to 01:00"), shown as they come.
  const days = weekdays()
  const lines: [string, string][] =
    pitch.source === 'maps'
      ? days.map((d) => [d, t('range', { a: hour(pitch.openHour), b: hour(pitch.closeHour) })])
      : pitch.hours.map((line) => [line.split(': ')[0], line.split(': ').slice(1).join(': ')])
  const todayHours = lines[todayIndex]?.[1]

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Title>{pitch.name}</Title>
        <ul className="mt-3 flex flex-wrap gap-2 text-small">
          <li className="inline-flex min-h-9 items-center rounded-full bg-panel px-3 ring-1 ring-divider">
            <Rating value={pitch.rating} count={pitch.reviewCount} />
          </li>
          <li className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-panel px-3 ring-1 ring-divider">
            <SoccerBallIcon aria-hidden size={16} weight="fill" />
            {t('pitch.kind', { surface: surfaceKey ? t(surfaceKey) : pitch.surface.toLowerCase() })}
          </li>
          <li className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-panel px-3 ring-1 ring-divider">
            <span className="font-semibold">{iqd(pitch.pricePerHour)}</span> <span className="text-muted">{t('perHour')}</span>
          </li>
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-panel p-4 ring-1 ring-divider">
        <p className="flex items-start gap-2">
          <MapPinIcon aria-hidden size={20} weight="fill" className="mt-0.5 shrink-0 text-muted" />
          <span>{pitch.address}</span>
        </p>
        <a
          href={directionsUrl(pitch.location)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
        >
          {t('getDirections')}
          <ArrowSquareOutIcon aria-hidden size={18} className="rtl:-scale-x-100" />
          <span className="sr-only">{t('opensMaps')}</span>
        </a>
      </div>

      {lines.length > 0 && (
        <details className="group rounded-lg bg-panel ring-1 ring-divider">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="font-semibold">{t('hours.title')}</span>
              {todayHours && <span className="text-muted">. {t('hours.today', { hours: todayHours })}</span>}
            </span>
            <CaretDownIcon aria-hidden size={20} weight="bold" className="shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="border-t border-divider px-4 py-3">
            {lines.map(([day, hours], i) => (
              <li key={day} className={`flex justify-between gap-4 py-1 ${i === todayIndex ? 'font-semibold' : ''}`}>
                <span>{day}{i === todayIndex ? ` ${t('hours.todayMark')}` : ''}</span>
                <span className={i === todayIndex ? '' : 'text-muted'}>{hours}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div>
        <h2 className="sr-only">{t('amenities.title')}</h2>
        <ul className="flex flex-wrap gap-2">
          {pitch.amenities.map((a) => {
            const { label, icon: I } = AMENITY[a]
            return (
              <li key={a} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-panel px-3 text-small ring-1 ring-divider">
                <I aria-hidden size={18} weight="duotone" />
                {t(label)}
              </li>
            )
          })}
        </ul>
      </div>

      {pitch.source === 'google' && <StatusTag tone="neutral">{t('pitch.googleNote')}</StatusTag>}
    </div>
  )
}
