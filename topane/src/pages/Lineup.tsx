import { useEffect, useRef, useState } from 'react'
import {
  ArrowSquareOutIcon, CalendarBlankIcon, ConfettiIcon, CopyIcon, EyeIcon, MapPinIcon, UserMinusIcon, UsersThreeIcon, XIcon,
} from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { Formation } from '../components/Formation'
import { Button, ButtonLink, EmptyState, StatusTag, Title } from '../components/ui'
import { SPOTS, findPlayer, type SpotId } from '../data/players'
import { useStore, type Booking } from '../state/store'
import { useToast } from '../state/ui'
import { directionsUrl } from '../lib/format'
import { useI18n } from '../i18n'

/** Task 2 starts here: the Lineup tab. Your booking on top, then your five. */
export default function Lineup() {
  const { t, join } = useI18n()
  const { booking, lineup, confirmedCount, openSpots, waitingSpots } = useStore()
  const toast = useToast()
  const [sheet, setSheet] = useState<SpotId | null>(null)

  if (!booking) {
    return (
      <Page title={t('lineup.pageTitle')} nav>
        <div className="pt-6">
          <Title>{t('lineup.pageTitle')}</Title>
        </div>
        <div className="mt-6">
          <EmptyState icon={UsersThreeIcon} title={t('noBooking.title')} action={<ButtonLink to="/">{t('findPitch')}</ButtonLink>}>
            {t('lineup.emptyBody')}
          </EmptyState>
        </div>
      </Page>
    )
  }

  const complete = confirmedCount === 5
  const watchPath = `/watch/${booking.id}`

  const copyLink = async () => {
    const url = `${window.location.origin}${watchPath}`
    try {
      await navigator.clipboard.writeText(url)
      toast(t('lineup.copied'), 'success')
    } catch {
      toast(t('lineup.copyFallback', { url }))
    }
  }

  return (
    <Page title={t('lineup.pageTitle')} nav>
      <div className="pt-6">
        <Title>{booking.teamName || t('team.mine')}</Title>
      </div>

      <BookingCard booking={booking} />

      <section aria-labelledby="progress" className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="progress" className="text-heading font-semibold">{t('lineup.confirmed', { n: confirmedCount })}</h2>
          {waitingSpots.length > 0 && (
            <StatusTag tone="waiting">
              {t(waitingSpots.length === 1 ? 'lineup.pendingOne' : 'lineup.pendingMany', { n: waitingSpots.length })}
            </StatusTag>
          )}
        </div>
        <ol aria-hidden className="mt-2 grid grid-cols-5 gap-1.5">
          {SPOTS.map((s, i) => (
            <li key={s.id} className={`h-2 rounded-full ${i < confirmedCount ? 'bg-ink' : 'border border-line'}`} />
          ))}
        </ol>
        <p className="mt-2 text-muted" aria-live="polite">
          {complete
            ? t('lineup.allYes')
            : openSpots.length > 0
              ? t('lineup.needed', { list: join(openSpots.map((s) => t(`spotWord.${s}`))) })
              : t('lineup.allInvited')}
        </p>
      </section>

      <div className="mt-5">
        <Formation lineup={lineup} onPickFilled={setSheet} />
      </div>

      <section aria-label={t('lineup.nextStep')} className="mt-6 flex flex-col gap-3">
        {complete && (
          <div className="flex items-start gap-3 rounded-lg border-2 border-success p-4">
            <ConfettiIcon aria-hidden size={28} weight="fill" className="mt-0.5 shrink-0 text-success" />
            <div>
              <p className="font-semibold">{t('lineup.completeTitle')}</p>
              <p className="text-muted">{t('lineup.completeBody')}</p>
            </div>
          </div>
        )}
        {complete ? (
          <ButtonLink to={watchPath}>{t('lineup.openSpectator')}</ButtonLink>
        ) : openSpots.length > 0 ? (
          <ButtonLink to={`/lineup/fill/${openSpots[0]}`}>{t('lineup.findFor', { spot: t(`spotIn.${openSpots[0]}`) })}</ButtonLink>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="secondary" onClick={copyLink} className="sm:flex-1">
            <CopyIcon aria-hidden size={20} />
            {t('lineup.copy')}
          </Button>
          {!complete && (
            <ButtonLink to={watchPath} variant="secondary" className="sm:flex-1">
              <EyeIcon aria-hidden size={20} />
              {t('lineup.preview')}
            </ButtonLink>
          )}
        </div>
      </section>

      {sheet && <SpotSheet spot={sheet} onClose={() => setSheet(null)} />}
    </Page>
  )
}

/** The booking itself, so the Lineup tab answers "when and where are we playing?" first. */
function BookingCard({ booking }: { booking: Booking }) {
  const { t, shortDate, slot } = useI18n()
  return (
    <section aria-label={t('lineup.bookingCard')} className="mt-4 rounded-lg border-2 border-divider bg-panel p-4">
      <div className="flex gap-4">
        {booking.pitch.photo && <img src={booking.pitch.photo.src} alt="" className="size-20 shrink-0 rounded-md object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold">
            <CalendarBlankIcon aria-hidden size={18} weight="fill" className="shrink-0" />
            {shortDate(booking.date)}, {slot(booking.hour)}
          </p>
          <p className="flex items-center gap-1.5">
            <MapPinIcon aria-hidden size={18} weight="fill" className="shrink-0 text-muted" />
            {booking.pitch.name}
          </p>
          <p className="mt-1 text-small text-muted">{t('lineup.bookingId', { id: booking.id })}</p>
          <p className="text-small text-muted">{t(booking.payment === 'fastpay' ? 'booked.paidFast' : 'booked.cash')}</p>
        </div>
      </div>
      <div className="mt-2 border-t border-divider pt-1">
        <a
          href={directionsUrl(booking.pitch.location)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
        >
          {t('getDirections')}
          <ArrowSquareOutIcon aria-hidden size={18} className="rtl:-scale-x-100" />
          <span className="sr-only">{t('opensMaps')}</span>
        </a>
      </div>
    </section>
  )
}

/** Options for a filled spot: undo an invite or free the spot (user control and freedom). */
function SpotSheet({ spot, onClose }: { spot: SpotId; onClose: () => void }) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const { lineup, cancelInvite, remove } = useStore()
  const toast = useToast()
  const state = lineup[spot]

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (!d.open) d.showModal()
    const close = () => onClose()
    d.addEventListener('close', close)
    return () => d.removeEventListener('close', close)
  }, [onClose])

  if (state.status === 'open') return null
  const player = findPlayer(state.playerId)
  const waiting = state.status === 'invited'
  const name = player?.name ?? ''

  const act = () => {
    if (waiting) {
      cancelInvite(spot)
      toast(t('toast.cancelled', { name }))
    } else {
      remove(spot)
      toast(t('toast.removed', { name, spot: t(`spot.${spot}`) }))
    }
    ref.current?.close()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-lg border-2 border-line bg-panel p-0 text-ink shadow-overlay backdrop:bg-base/70"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="sheet-title" className="text-heading font-semibold"><bdi>{name}</bdi></h2>
            <p className="text-muted">
              {t('sheet.meta', { spot: t(`spot.${spot}`), rating: player?.rating.toFixed(1) ?? '', games: player?.games ?? 0 })}
            </p>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label={t('close')} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-base">
            <XIcon aria-hidden size={20} weight="bold" />
          </button>
        </div>
        {waiting ? <StatusTag tone="waiting">{t('sheet.waiting')}</StatusTag> : <StatusTag tone="success">{t('status.confirmed')}</StatusTag>}
        <div className="flex flex-col gap-2">
          <Button variant="secondary" onClick={act}>
            <UserMinusIcon aria-hidden size={20} />
            {t(waiting ? 'sheet.cancel' : 'sheet.remove')}
          </Button>
          {!waiting && <p className="text-small text-muted">{t('sheet.removeNote')}</p>}
          <Button variant="quiet" onClick={() => ref.current?.close()}>
            {waiting ? t('sheet.keepInvite') : t('sheet.keep', { name })}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
