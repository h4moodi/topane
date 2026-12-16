import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { XIcon } from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { DateStrip } from '../components/DateStrip'
import { PitchMap, type MapPitch } from '../components/PitchMap'
import { Button, ButtonLink, ErrorState, LoadingNote, Skeleton, Title } from '../components/ui'
import { usePitches } from '../hooks/usePlaces'
import { firstFree } from '../data/slots'
import { CITY_CENTRE, distanceKm } from '../lib/format'
import { nextDays, pickDate } from '../lib/dates'
import { useStore } from '../state/store'
import { useI18n } from '../i18n'
import { FreeTag } from './Home'

type Pin = MapPitch & { km: number; next: number | null }

/** Task 1, the map way in: the same pitches as Home, placed where they are. */
export default function MapPage() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const days = useMemo(() => nextDays(7), [])
  const date = pickDate(params.get('date'), days)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { state, retry, useSample } = usePitches(params.get('demo') === 'error')
  const { booking } = useStore()

  const setDate = (d: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (d === days[0]) next.delete('date')
        else next.set('date', d)
        return next
      },
      { replace: true },
    )

  const pins: Pin[] = useMemo(() => {
    if (state.status !== 'ready') return []
    const mine = booking ? { pitchId: booking.pitch.id, date: booking.date, hour: booking.hour } : null
    return state.data.map((p) => {
      const next = firstFree(p, date, mine)
      return { ...p, km: distanceKm(CITY_CENTRE, p.location), next, full: next === null }
    })
  }, [state, date, booking])

  const selected = pins.find((p) => p.id === selectedId)
  const mapHeight = 'h-[calc(100dvh-22rem)] min-h-80 md:h-[calc(100dvh-17rem)]'

  return (
    <Page title={t('map.pageTitle')} nav wide>
      <div className="pt-6">
        <Title>{t('map.title')}</Title>
        <p className="mt-1 text-muted">{t('map.sub')}</p>
      </div>

      <div className="mt-4">
        <DateStrip days={days} value={date} onChange={setDate} />
      </div>

      <div className="mt-4">
        {state.status === 'loading' && (
          <div className={`relative ${mapHeight}`}>
            <Skeleton className="h-full w-full rounded-lg" />
            <div className="absolute inset-x-0 top-4 flex justify-center">
              <LoadingNote>{t('map.loading')}</LoadingNote>
            </div>
          </div>
        )}
        {state.status === 'error' && (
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
        )}
        {state.status === 'ready' && (
          <div className="relative">
            <PitchMap pitches={pins} selectedId={selectedId} onSelect={setSelectedId} className={mapHeight} />
            {selected ? (
              <div className="absolute inset-x-3 bottom-3 z-[500] rounded-lg border-2 border-line bg-panel p-4 shadow-overlay md:end-3 md:start-auto md:w-96">
                <Preview pin={selected} date={date} onClose={() => setSelectedId(null)} />
              </div>
            ) : (
              <p className="mt-3 text-small text-muted">{t('map.hint')}</p>
            )}
          </div>
        )}
      </div>
    </Page>
  )
}

function Preview({ pin, date, onClose }: { pin: Pin; date: string; onClose: () => void }) {
  const { t, iqd, km } = useI18n()
  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex gap-3 pe-10">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('map.closePreview')}
          className="absolute -end-2 -top-2 inline-flex size-11 items-center justify-center rounded-md hover:bg-base"
        >
          <XIcon aria-hidden size={20} weight="bold" />
        </button>
        {pin.photos[0] && <img src={pin.photos[0].src} alt="" className="size-16 shrink-0 rounded-md object-cover" />}
        <div className="min-w-0">
          <p className="font-semibold">{pin.name}</p>
          <p className="text-small text-muted">
            <bdi>{pin.area}</bdi>{t('listSep')}{km(pin.km)}{t('listSep')}{iqd(pin.pricePerHour)} {t('perHour')}
          </p>
          <FreeTag next={pin.next} />
        </div>
      </div>
      <ButtonLink to={`/pitch/${encodeURIComponent(pin.id)}?date=${date}&from=map`} className="w-full">
        {t('map.seeTimes')}
      </ButtonLink>
    </div>
  )
}
