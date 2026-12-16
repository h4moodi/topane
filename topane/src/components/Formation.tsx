import { Link } from 'react-router-dom'
import { CheckIcon, ClockIcon, PlusIcon } from '@phosphor-icons/react'
import { ME_ID, SPOTS, findPlayer, type SpotId } from '../data/players'
import type { Lineup } from '../state/store'
import { useI18n } from '../i18n'

/**
 * The lineup drawn on a night pitch. Each spot shows a shape and a word for its state:
 * solid shirt + "Confirmed", faded shirt + clock + "Waiting", dashed circle + "Open".
 * Interactive for the captain; read-only on the spectator page.
 * Left and right on the pitch are real positions, so they do not flip for right-to-left languages.
 */
export function Formation({
  lineup,
  onPickFilled,
  readOnly = false,
}: {
  lineup: Lineup
  onPickFilled?: (spot: SpotId) => void
  readOnly?: boolean
}) {
  const { t } = useI18n()
  return (
    <div className="turf-stripes relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-lg border-2 border-divider bg-turf">
      <PitchLines />
      <ul aria-label={t('form.aria')} className="absolute inset-0">
        {SPOTS.map((s) => {
          const state = lineup[s.id]
          const spotName = t(`spot.${s.id}`)
          const player = state.status !== 'open' ? (state.playerId === ME_ID ? null : findPlayer(state.playerId)) : null
          const isMe = state.status !== 'open' && state.playerId === ME_ID
          // Spectators see "Captain"; only the captain sees "You".
          const name = isMe ? (readOnly ? t('form.captain') : t('form.you')) : player?.name ?? ''

          let token
          if (state.status === 'open') {
            const inner = (
              <>
                <span className="flex size-14 items-center justify-center rounded-full border-2 border-dashed border-ink bg-veil">
                  <PlusIcon aria-hidden size={24} weight="bold" />
                </span>
                <Label title={spotName} sub={t('form.open')} subClass="text-ink" />
              </>
            )
            token = readOnly ? (
              <div className="flex flex-col items-center gap-1">{inner}</div>
            ) : (
              <Link
                to={`/lineup/fill/${s.id}`}
                aria-label={t('form.ariaOpen', { spot: spotName })}
                className="group flex flex-col items-center gap-1 rounded-md p-1 transition-transform active:scale-95"
              >
                {inner}
              </Link>
            )
          } else {
            const waiting = state.status === 'invited'
            const inner = (
              <>
                <span className="relative" dir="ltr">
                  <span
                    className={`flex size-14 items-center justify-center rounded-full text-body font-semibold ${
                      waiting ? 'border-2 border-dashed border-kit bg-veil text-ink' : 'bg-kit text-on-kit'
                    }`}
                  >
                    {isMe ? (readOnly ? t('form.cBadge') : t('form.you')) : player?.initials}
                  </span>
                  {isMe && !readOnly && (
                    <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 border-base bg-ink text-small font-semibold text-base" title={t('form.captain')}>
                      {t('form.cBadge')}
                    </span>
                  )}
                  <span
                    className={`absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-base ${
                      waiting ? 'bg-waiting text-base' : 'bg-success text-base'
                    }`}
                  >
                    {waiting ? <ClockIcon aria-hidden size={14} weight="bold" /> : <CheckIcon aria-hidden size={14} weight="bold" />}
                  </span>
                </span>
                <Label title={name} sub={waiting ? t('form.waiting') : spotName} subClass={waiting ? 'text-waiting' : 'text-muted'} />
              </>
            )
            const aria = t('form.ariaFilled', {
              spot: spotName,
              name: isMe ? `${name}, ${t('form.ariaCaptain')}` : name,
              state: waiting ? t('form.stateWaiting') : t('form.stateConfirmed'),
            })
            token =
              readOnly || isMe || !onPickFilled ? (
                <div aria-label={aria} className="flex flex-col items-center gap-1">{inner}</div>
              ) : (
                <button
                  type="button"
                  aria-label={`${aria}. ${t('form.options')}`}
                  onClick={() => onPickFilled(s.id)}
                  className="flex flex-col items-center gap-1 rounded-md p-1 transition-transform active:scale-95"
                >
                  {inner}
                </button>
              )
          }

          return (
            <li
              key={s.id}
              className="absolute w-32 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
            >
              <div className="flex justify-center">{token}</div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Label({ title, sub, subClass }: { title: string; sub: string; subClass: string }) {
  return (
    <span className="flex max-w-32 flex-col items-center rounded-sm bg-veil px-2 text-center leading-tight">
      <span dir="auto" className="max-w-28 truncate text-small font-semibold">{title}</span>
      <span className={`text-small ${subClass}`}>{sub}</span>
    </span>
  )
}

function PitchLines() {
  return (
    <svg aria-hidden viewBox="0 0 300 400" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <g fill="none" stroke="var(--chalk)" strokeWidth="2.5">
        <rect x="12" y="12" width="276" height="376" rx="5" />
        <line x1="12" y1="200" x2="288" y2="200" />
        <circle cx="150" cy="200" r="40" />
        <rect x="82" y="12" width="136" height="56" />
        <rect x="82" y="332" width="136" height="56" />
      </g>
    </svg>
  )
}
