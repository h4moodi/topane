import { ArrowSquareOutIcon, CheckCircleIcon, TicketIcon } from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { ButtonLink, EmptyState, Title } from '../components/ui'
import { useStore } from '../state/store'
import { directionsUrl } from '../lib/format'
import { useI18n } from '../i18n'

/** Task 1 ends here, and Task 2 starts from the main button. */
export default function Booked() {
  const { t, iqd, longDate, slot } = useI18n()
  const { booking, openSpots, confirmedCount } = useStore()

  if (!booking) {
    return (
      <Page title={t('noBooking.title')}>
        <div className="mt-8">
          <EmptyState icon={TicketIcon} title={t('noBooking.title')} action={<ButtonLink to="/">{t('findPitch')}</ButtonLink>}>
            {t('noBooking.body')}
          </EmptyState>
        </div>
      </Page>
    )
  }

  const rows: [string, string][] = [
    [t('booked.id'), booking.id],
    ...(booking.teamName ? [[t('booked.team'), booking.teamName] as [string, string]] : []),
    [t('booked.payment'), t(booking.payment === 'fastpay' ? 'booked.paidFast' : 'booked.cash')],
    [t('price.total'), iqd(booking.price)],
  ]

  return (
    <Page title={t('booked.title')}>
      <div className="flex flex-col items-center pt-10 text-center">
        <span className="flex size-20 items-center justify-center rounded-full border-2 border-success">
          <CheckCircleIcon aria-hidden size={48} weight="fill" className="confirm-done text-success" />
        </span>
        <Title className="mt-4">{t('booked.title')}</Title>
        <p className="mt-2 max-w-md text-muted">
          {t('booked.sentence', { pitch: booking.pitch.name, date: longDate(booking.date), range: slot(booking.hour) })}
        </p>
      </div>

      <section aria-label={t('booked.details')} className="mt-8 rounded-lg border-2 border-divider bg-panel p-4">
        <dl className="divide-y divide-divider">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2">
              <dt className="text-muted">{k}</dt>
              <dd className="text-end font-semibold">{v}</dd>
            </div>
          ))}
          {/* Same shape as the rows above: label at the start, value at the end, then the link under the value. */}
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{t('booked.where')}</dt>
            <dd className="flex flex-col items-end text-end">
              <span className="font-semibold">{booking.pitch.address}</span>
              <a
                href={directionsUrl(booking.pitch.location)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-semibold underline decoration-line decoration-2 underline-offset-4"
              >
                {t('getDirections')}
                <ArrowSquareOutIcon aria-hidden size={18} className="rtl:-scale-x-100" />
                <span className="sr-only">{t('opensMaps')}</span>
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="next-step" className="mt-8">
        <h2 id="next-step" className="text-heading font-semibold">{t('booked.next')}</h2>
        <p className="mt-1 text-muted">
          {t('booked.filled', { n: confirmedCount })}{' '}
          {openSpots.length === 0
            ? t('booked.complete')
            : t(openSpots.length === 1 ? 'booked.openOne' : 'booked.openMany', { n: openSpots.length })}
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to="/lineup" className="sm:flex-1">{t('booked.setup')}</ButtonLink>
          <ButtonLink to="/" variant="secondary" className="sm:flex-1">{t('backToPitches')}</ButtonLink>
        </div>
      </section>
    </Page>
  )
}
