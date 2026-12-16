import { useParams } from 'react-router-dom'
import { CalendarBlankIcon, CopyIcon, EyeIcon, LinkBreakIcon, MapPinIcon } from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { Formation } from '../components/Formation'
import { Button, ButtonLink, EmptyState, StatusTag, Title } from '../components/ui'
import { useStore } from '../state/store'
import { useToast } from '../state/ui'
import { directionsUrl } from '../lib/format'
import { fromISODate, todayISO } from '../lib/dates'
import { useI18n } from '../i18n'

/** Task 2 ends here: the read-only page spectators open from the shared link. */
export default function Spectator() {
  const { t, join, longDate, slot } = useI18n()
  const { id } = useParams()
  const { booking, lineup, confirmedCount, openSpots } = useStore()
  const toast = useToast()

  if (!booking || booking.id !== id) {
    return (
      <Page title={t('spec.notFoundPage')} back={{ to: '/', label: t('backHome') }}>
        <div className="mt-8">
          <EmptyState icon={LinkBreakIcon} title={t('spec.notFoundTitle')} action={<ButtonLink to="/">{t('findPitch')}</ButtonLink>}>
            {t('spec.notFoundBody')}
          </EmptyState>
        </div>
      </Page>
    )
  }

  const team = booking.teamName || t('team.default')
  const days = Math.round((fromISODate(booking.date).getTime() - fromISODate(todayISO()).getTime()) / 86400000)
  const when = days <= 0 ? t('when.today') : days === 1 ? t('when.tomorrow') : t('when.inDays', { n: days })
  const open = openSpots.map((s) => t(`spotWord.${s}`))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast(t('lineup.copied'), 'success')
    } catch {
      toast(t('lineup.copyFallback', { url: window.location.href }))
    }
  }

  return (
    <Page title={t('spec.pageTitle', { team })} back={{ to: '/lineup', label: t('backToLineup') }}>
      <div className="pt-6">
        <StatusTag tone="neutral" icon={EyeIcon}>{t('spec.tag')}</StatusTag>
        <Title className="mt-2">{team}</Title>
        <p className="mt-1 text-muted">{t('spec.sub', { pitch: booking.pitch.name })}</p>
      </div>

      <dl className="mt-5 grid gap-3 rounded-lg border-2 border-divider bg-panel p-4 sm:grid-cols-2">
        <div className="flex gap-3">
          <CalendarBlankIcon aria-hidden size={22} weight="fill" className="mt-0.5 shrink-0 text-muted" />
          <div>
            <dt className="text-small text-muted">{t('spec.kickoff', { when })}</dt>
            <dd className="font-semibold">{longDate(booking.date)}, {slot(booking.hour)}</dd>
          </div>
        </div>
        <div className="flex gap-3">
          <MapPinIcon aria-hidden size={22} weight="fill" className="mt-0.5 shrink-0 text-muted" />
          <div>
            <dt className="text-small text-muted">{t('spec.where')}</dt>
            <dd className="font-semibold">{booking.pitch.name}</dd>
            <dd className="text-small text-muted">{booking.pitch.address}</dd>
          </div>
        </div>
      </dl>

      <section aria-labelledby="who" className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="who" className="text-heading font-semibold">{t('spec.who')}</h2>
          {confirmedCount === 5 ? (
            <StatusTag tone="success">{t('spec.full')}</StatusTag>
          ) : (
            <StatusTag tone="neutral">{t('lineup.confirmed', { n: confirmedCount })}</StatusTag>
          )}
        </div>
        {open.length > 0 && <p className="mt-1 text-muted">{t('spec.lookingFor', { list: join(open) })}</p>}
        <div className="mt-4">
          <Formation lineup={lineup} readOnly />
        </div>
      </section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a
          href={directionsUrl(booking.pitch.location)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-action px-5 font-semibold text-on-action transition-[transform,filter] duration-150 hover:brightness-105 active:scale-[.97] active:brightness-90 sm:flex-1"
        >
          <MapPinIcon aria-hidden size={20} weight="fill" />
          {t('getDirections')}
          <span className="sr-only">{t('opensMaps')}</span>
        </a>
        <Button variant="secondary" onClick={copy} className="sm:flex-1">
          <CopyIcon aria-hidden size={20} />
          {t('spec.copy')}
        </Button>
      </div>
    </Page>
  )
}
