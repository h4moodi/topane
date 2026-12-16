import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { CheckIcon, HandshakeIcon, MagnifyingGlassIcon, MapPinIcon, ProhibitIcon, StarIcon, UsersThreeIcon, XIcon } from '@phosphor-icons/react'
import { ActionBar, Page } from '../components/Layout'
import { Button, ButtonLink, EmptyState, LoadingNote, Skeleton, StatusTag, Title } from '../components/ui'
import { ME_ID, PLAYERS, SPOTS, findPlayer, spotById, type Player, type SpotId } from '../data/players'
import { useStore } from '../state/store'
import { useToast } from '../state/ui'
import { useI18n } from '../i18n'

/** Task 2, step 2: invite a player into one open spot. */
export default function FillSpot() {
  const { t, km } = useI18n()
  const { spot: spotParam } = useParams()
  const spot = spotById(spotParam ?? '')
  const store = useStore()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [samePosition, setSamePosition] = useState(true)
  const [playedOnly, setPlayedOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState<string | null>(null)

  useEffect(() => {
    // Simulated search for nearby players, so the loading state is real.
    const timer = window.setTimeout(() => setLoading(false), 600)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!sending || !spot) return
    const timer = window.setTimeout(() => {
      store.invite(spot.id, sending)
      toast(t('toast.sent', { name: findPlayer(sending)?.name ?? '' }))
      setSending(null)
    }, 600)
    return () => clearTimeout(timer)
  }, [sending, spot, store, toast, t])

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PLAYERS.filter((p) => !samePosition || !spot || p.position === spot.position)
      .filter((p) => !playedOnly || p.playedWithYou)
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .sort((a, b) => Number(b.playedWithYou) - Number(a.playedWithYou) || a.km - b.km)
  }, [query, samePosition, playedOnly, spot])

  const back = { to: '/lineup', label: t('backToLineup') }

  if (!store.booking || !spot) {
    return (
      <Page title={t('fill.pageTitle')} back={back}>
        <div className="mt-8">
          {!store.booking ? (
            <EmptyState icon={UsersThreeIcon} title={t('noBooking.title')} action={<ButtonLink to="/">{t('findPitch')}</ButtonLink>}>
              {t('fill.noBookingBody')}
            </EmptyState>
          ) : (
            <EmptyState icon={ProhibitIcon} title={t('fill.noSpotTitle')} action={<ButtonLink to="/lineup">{t('backToLineup')}</ButtonLink>}>
              {t('fill.noSpotBody')}
            </EmptyState>
          )}
        </div>
      </Page>
    )
  }

  const id: SpotId = spot.id
  const state = store.lineup[id]
  const holder = state.status !== 'open' ? (state.playerId === ME_ID ? null : findPlayer(state.playerId)) : null
  const spotIn = t(`spotIn.${id}`)
  const filters = samePosition || playedOnly || query.trim() !== ''
  // Once this spot is taken, the next open spot is one tap away instead of a trip back to the lineup.
  const nextOpen = SPOTS.find((s) => s.id !== id && store.lineup[s.id].status === 'open')

  return (
    <Page title={t('fill.title', { spot: spotIn })} back={back}>
      <div className="pt-6">
        <Title>{t('fill.title', { spot: spotIn })}</Title>
        <p className="mt-1 text-muted">{t('fill.sub')}</p>
      </div>

      {state.status !== 'open' && (
        <div
          role="status"
          className={`mt-5 flex flex-col gap-3 rounded-lg border-2 p-4 sm:flex-row sm:items-center sm:justify-between ${
            state.status === 'confirmed' ? 'border-success' : 'border-waiting'
          }`}
        >
          {state.status === 'confirmed' ? (
            <StatusTag tone="success" className="!text-body">
              {t('fill.playing', { name: holder?.name ?? t('form.you'), spot: spotIn })}
            </StatusTag>
          ) : (
            <StatusTag tone="waiting" className="!text-body">{t('fill.waitingFor', { name: holder?.name ?? '' })}</StatusTag>
          )}
          {state.status === 'invited' && (
            <Button
              variant="secondary"
              onClick={() => {
                store.cancelInvite(id)
                toast(t('toast.cancelled', { name: holder?.name ?? '' }))
              }}
            >
              {t('sheet.cancel')}
            </Button>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3">
        <div className="relative">
          <label htmlFor="player-search" className="sr-only">{t('fill.searchLabel')}</label>
          <MagnifyingGlassIcon aria-hidden size={20} weight="bold" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id="player-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('fill.searchPh')}
            autoComplete="off"
            className="min-h-12 w-full rounded-md border-2 border-line bg-panel ps-12 pe-12 text-body placeholder:text-muted focus:border-ink focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label={t('search.clear')} className="absolute end-1 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-md hover:bg-base">
              <XIcon aria-hidden size={20} weight="bold" />
            </button>
          )}
        </div>
        <div role="group" aria-label={t('fill.filters')} className="flex flex-wrap gap-2">
          <Chip on={samePosition} onClick={() => setSamePosition((v) => !v)}>{t('fill.samePos', { pos: t(`posWord.${spot.position}`) })}</Chip>
          <Chip on={playedOnly} onClick={() => setPlayedOnly((v) => !v)}>{t('fill.played')}</Chip>
        </div>
      </div>

      <section className="mt-4">
        {loading ? (
          <div>
            <LoadingNote>{t('fill.loading', { area: store.booking.pitch.area })}</LoadingNote>
            <ul aria-hidden className="mt-2 divide-y divide-divider">
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <Skeleton className="size-12 shrink-0 !rounded-full" />
                  <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-2/3" /></div>
                  <Skeleton className="h-11 w-24" />
                </li>
              ))}
            </ul>
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={MagnifyingGlassIcon}
            title={query.trim() ? t('fill.emptyQuery', { q: query.trim() }) : t('fill.emptyFilters')}
            action={
              filters && (
                <Button variant="secondary" onClick={() => { setQuery(''); setSamePosition(false); setPlayedOnly(false) }}>
                  {t('fill.showAll')}
                </Button>
              )
            }
          >
            {t('fill.emptyBody')}
          </EmptyState>
        ) : (
          <>
            <p className="text-small text-muted" aria-live="polite">
              {list.length === 1 ? t('fill.countOne') : t('fill.countMany', { n: list.length })}
            </p>
            <ul className="divide-y divide-divider">
              {list.map((p) => (
                <PlayerRow
                  key={p.id}
                  player={p}
                  distance={km(p.km)}
                  spotOpen={state.status === 'open'}
                  inLineup={store.spotOfPlayer(p.id)}
                  thisSpot={id}
                  sending={sending === p.id}
                  busy={sending !== null}
                  onInvite={() => setSending(p.id)}
                  showPosition={!samePosition}
                />
              ))}
            </ul>
          </>
        )}
      </section>

      {state.status !== 'open' && (
        <ActionBar>
          {nextOpen ? (
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <ButtonLink to={`/lineup/fill/${nextOpen.id}`} className="w-full sm:flex-1">
                {t('fill.title', { spot: t(`spotIn.${nextOpen.id}`) })}
              </ButtonLink>
              <ButtonLink to="/lineup" variant="secondary" className="w-full sm:flex-1">{t('backToLineup')}</ButtonLink>
            </div>
          ) : (
            <ButtonLink to="/lineup" className="w-full">{t('backToLineup')}</ButtonLink>
          )}
        </ActionBar>
      )}
    </Page>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 text-small transition-colors ${
        on ? 'border-ink bg-ink font-semibold text-base' : 'border-line hover:border-ink'
      }`}
    >
      {on && <CheckIcon aria-hidden size={16} weight="bold" />}
      {children}
    </button>
  )
}

function PlayerRow({
  player,
  distance,
  spotOpen,
  inLineup,
  thisSpot,
  sending,
  busy,
  onInvite,
  showPosition,
}: {
  player: Player
  distance: string
  spotOpen: boolean
  inLineup: SpotId | null
  thisSpot: SpotId
  sending: boolean
  busy: boolean
  onInvite: () => void
  /** Hidden while the list is filtered to this spot's position: every row would say the same word. */
  showPosition: boolean
}) {
  const { t } = useI18n()
  const store = useStore()
  const state = inLineup ? store.lineup[inLineup] : null
  let action
  if (inLineup === thisSpot && state?.status === 'invited') action = <StatusTag tone="waiting">{t('fill.invited')}</StatusTag>
  else if (inLineup === thisSpot) action = <StatusTag tone="success">{t('fill.joined')}</StatusTag>
  else if (inLineup) action = <StatusTag tone="neutral">{t('fill.inLineup')}</StatusTag>
  else
    action = (
      <Button
        variant="secondary"
        onClick={onInvite}
        disabled={!spotOpen || (busy && !sending)}
        busy={sending}
        aria-label={t('fill.inviteAria', { name: player.name })}
        className="min-h-11 min-w-24 px-4"
      >
        {t(sending ? 'fill.sending' : 'fill.invite')}
      </Button>
    )

  return (
    <li className="flex items-center gap-3 py-3">
      <span aria-hidden dir="ltr" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-kit font-semibold text-on-kit">
        {player.initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <bdi className="font-semibold">{player.name}</bdi>
          {player.playedWithYou && (
            <span aria-hidden className="inline-flex items-center gap-1 rounded-full bg-base px-2 text-small text-ink ring-1 ring-divider">
              <HandshakeIcon size={14} weight="fill" />
              {t('fill.played')}
            </span>
          )}
        </p>
        {/* Screen readers get one sentence; the eye gets the same facts as short, separate items. */}
        <p className="sr-only">
          {t('fill.meta', { pos: t(`pos.${player.position}`), rating: player.rating.toFixed(1), games: player.games, km: distance })}
          {player.playedWithYou ? `. ${t('fill.played')}` : ''}
        </p>
        <p aria-hidden className="mt-0.5 flex flex-wrap items-center gap-x-3 text-small text-muted">
          {showPosition && <span>{t(`pos.${player.position}`)}</span>}
          <span className="inline-flex items-center gap-1">
            <StarIcon size={14} weight="fill" className="text-ink" />
            <span className="font-semibold text-ink">{player.rating.toFixed(1)}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPinIcon size={14} weight="fill" />
            {distance}
          </span>
          <span>{t('fill.games', { n: player.games })}</span>
        </p>
      </div>
      <div className="shrink-0">{action}</div>
    </li>
  )
}
