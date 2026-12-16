import { useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CalendarXIcon, CheckCircleIcon, CircleIcon, MoneyIcon, WalletIcon, WarningCircleIcon, type Icon } from '@phosphor-icons/react'
import { ActionBar, Page } from '../components/Layout'
import { CheckeredConfirmButton } from '../components/ConfirmButton'
import { Button, ButtonLink, EmptyState, ErrorState, LoadingNote, Skeleton, Title } from '../components/ui'
import { usePitch } from '../hooks/usePlaces'
import { slotsFor } from '../data/slots'
import { nextDays, pickDate } from '../lib/dates'
import { makeBookingId, useStore, type Payment } from '../state/store'
import { useI18n, type Key } from '../i18n'

const PAYMENTS: { id: Payment; title: Key; body: Key; icon: Icon }[] = [
  { id: 'fastpay', title: 'pay.fastpay', body: 'pay.fastpayBody', icon: WalletIcon },
  { id: 'cash', title: 'pay.cash', body: 'pay.cashBody', icon: MoneyIcon },
]

const TEAM_MAX = 30

/** Task 1, step 3: check everything before committing (summary card, Lab 7). */
export default function Review() {
  const { t, iqd, longDate, slot: slotText } = useI18n()
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const days = useMemo(() => nextDays(7), [])
  const date = pickDate(params.get('date'), days)
  const hour = Number(params.get('time'))
  const fromMap = params.get('from') === 'map'
  const { state, retry } = usePitch(id)
  const { booking, book } = useStore()

  const [team, setTeam] = useState(booking?.teamName ?? '')
  const [showError, setShowError] = useState(false)
  const [payment, setPayment] = useState<Payment>('fastpay')
  // Once confirming starts, the slot becomes "yours"; keep showing this screen until we move on.
  const [locked, setLocked] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const fieldId = useId()

  const detailUrl = `/pitch/${encodeURIComponent(id ?? '')}?date=${date}&time=${hour}${fromMap ? '&from=map' : ''}`
  const back = { to: detailUrl, label: t('backToTimes') }

  if (state.status === 'loading') {
    return (
      <Page title={t('review.title')} back={back}>
        <div className="mt-6 flex flex-col gap-4">
          <LoadingNote>{t('review.loading')}</LoadingNote>
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </Page>
    )
  }
  if (state.status === 'error') {
    return (
      <Page title={t('review.title')} back={back}>
        <div className="mt-8">
          <ErrorState title={t('pitch.errTitle')} action={<Button onClick={retry}>{t('tryAgain')}</Button>}>
            {t('pitch.errBody')}
          </ErrorState>
        </div>
      </Page>
    )
  }

  const pitch = state.data
  const mine = booking ? { pitchId: booking.pitch.id, date: booking.date, hour: booking.hour } : null
  const slot = pitch ? slotsFor(pitch, date, mine).find((s) => s.hour === hour) : undefined

  if (!pitch || !slot || (slot.status !== 'free' && !locked)) {
    return (
      <Page title={t('review.unavailPage')} back={back}>
        <div className="mt-8">
          <EmptyState
            icon={CalendarXIcon}
            title={t('review.unavailTitle')}
            action={
              <ButtonLink to={pitch ? `/pitch/${encodeURIComponent(pitch.id)}?date=${date}` : '/'}>{t('review.pickAnother')}</ButtonLink>
            }
          >
            {t('review.unavailBody')}
          </EmptyState>
        </div>
      </Page>
    )
  }

  // The team name is optional. The only thing to catch is a name too long to fit the match page.
  const trimmed = team.trim()
  const error = trimmed.length > TEAM_MAX ? t('team.tooLong', { n: trimmed.length }) : null
  const visibleError = showError ? error : null
  const errorId = `${fieldId}-error`
  const hintId = `${fieldId}-hint`

  const validate = () => {
    if (error) {
      setShowError(true)
      inputRef.current?.focus()
      return false
    }
    setLocked(true)
    return true
  }

  const confirm = () => {
    book({
      id: makeBookingId(date),
      pitch: {
        id: pitch.id,
        name: pitch.name,
        area: pitch.area,
        address: pitch.address,
        location: pitch.location,
        photo: pitch.photos[0],
      },
      date,
      hour,
      price: pitch.pricePerHour,
      payment,
      teamName: trimmed,
      createdAt: Date.now(),
    })
  }

  return (
    <Page title={t('review.title')} back={back}>
      <div className="pt-6">
        <Title>{t('review.title')}</Title>
        <p className="mt-1 text-muted">{t('review.sub')}</p>
      </div>

      <section aria-label={t('review.yourBooking')} className="mt-5 rounded-lg bg-panel p-4 shadow-card">
        <div className="flex gap-4">
          {pitch.photos[0] && <img src={pitch.photos[0].src} alt="" className="size-20 shrink-0 rounded-md object-cover" />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{pitch.name}</p>
            <p className="text-small text-muted">{pitch.area}</p>
            <p className="mt-1">{longDate(date)}</p>
            <p>{t('review.oneHour', { range: slotText(hour) })}</p>
          </div>
        </div>
        <div className="mt-2 border-t border-divider pt-1">
          <Link to={detailUrl} className="inline-flex min-h-11 items-center font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink">
            {t('review.changeTime')}
          </Link>
        </div>
      </section>

      <div className="mt-6">
        <label htmlFor={fieldId} className="font-semibold">{t('team.label')}</label>
        <p id={hintId} className="text-small text-muted">{t('team.hint')}</p>
        <input
          ref={inputRef}
          id={fieldId}
          value={team}
          onChange={(e) => setTeam(e.target.value)}
          onBlur={() => setShowError(true)}
          maxLength={40}
          autoComplete="off"
          placeholder={t('team.placeholder')}
          aria-invalid={visibleError ? true : undefined}
          aria-describedby={visibleError ? `${hintId} ${errorId}` : hintId}
          className={`mt-2 min-h-12 w-full rounded-md border-2 bg-panel px-4 text-body placeholder:text-muted focus:outline-none ${
            visibleError ? 'border-error' : 'border-line focus:border-ink'
          }`}
        />
        {visibleError && (
          <p id={errorId} className="mt-2 flex items-start gap-2 text-error">
            <WarningCircleIcon aria-hidden size={20} weight="fill" className="mt-0.5 shrink-0" />
            <span>{visibleError}</span>
          </p>
        )}
      </div>

      <fieldset className="mt-6">
        <legend className="font-semibold">{t('pay.legend')}</legend>
        <div className="mt-2 flex flex-col gap-2">
          {PAYMENTS.map((p) => {
            const on = payment === p.id
            const Mark = on ? CheckCircleIcon : CircleIcon
            return (
              <label
                key={p.id}
                className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-md p-3 transition-colors duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action ${
                  on ? 'bg-ink text-base' : 'bg-raised ring-1 ring-transparent hover:ring-line'
                }`}
              >
                <input type="radio" name="payment" value={p.id} checked={on} onChange={() => setPayment(p.id)} className="sr-only" />
                <p.icon aria-hidden size={24} weight="duotone" className="shrink-0" />
                <span className="flex-1">
                  <span className="block font-semibold">{t(p.title)}</span>
                  <span className={`block text-small ${on ? '' : 'text-muted'}`}>{t(p.body)}</span>
                </span>
                <Mark aria-hidden size={24} weight={on ? 'fill' : 'regular'} className={on ? 'shrink-0' : 'shrink-0 text-muted'} />
              </label>
            )
          })}
        </div>
      </fieldset>

      <dl className="mt-6 flex flex-col gap-1 border-t border-divider pt-4">
        <div className="flex justify-between"><dt className="text-muted">{t('price.pitch')}</dt><dd>{iqd(pitch.pricePerHour)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">{t('price.fee')}</dt><dd>{iqd(0)}</dd></div>
        <div className="mt-1 flex justify-between text-heading font-semibold"><dt>{t('price.total')}</dt><dd>{iqd(pitch.pricePerHour)}</dd></div>
      </dl>

      <ActionBar>
        <CheckeredConfirmButton
          label={payment === 'fastpay' ? t('review.payButton', { price: iqd(pitch.pricePerHour) }) : t('review.confirmButton')}
          validate={validate}
          onConfirm={confirm}
          onDone={() => navigate('/booked', { replace: true })}
        />
      </ActionBar>
    </Page>
  )
}
