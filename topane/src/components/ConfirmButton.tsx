import { useEffect, useRef, useState } from 'react'
import { CheckIcon, CircleNotchIcon } from '@phosphor-icons/react'
import { prefersReducedMotion } from '../state/ui'
import { useI18n } from '../i18n'

type Phase = 'idle' | 'rolling' | 'done'

const ROLL_MS = 1000
const HOLD_MS = 750

/**
 * Idea 1 from design-ideas.md: the checkered confirm button.
 * On press, a checkered ball rolls across and leaves a checkered pattern behind it (about 1 s),
 * then a tick and the word "Confirmed" appear in the button's label colour.
 * Under reduced motion there is no roll: a short spinner, then the tick and the word.
 */
export function CheckeredConfirmButton({
  label,
  validate,
  onConfirm,
  onDone,
}: {
  label: string
  /** Return false to stop (for example a form error). */
  validate?: () => boolean
  onConfirm: () => void
  onDone: () => void
}) {
  const { t } = useI18n()
  const [phase, setPhase] = useState<Phase>('idle')
  const [reduced] = useState(prefersReducedMotion)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const press = () => {
    if (phase !== 'idle') return
    if (validate && !validate()) return
    setPhase('rolling')
    timers.current.push(
      window.setTimeout(() => {
        onConfirm()
        setPhase('done')
        timers.current.push(window.setTimeout(onDone, HOLD_MS))
      }, reduced ? 500 : ROLL_MS),
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <p role="status" className="min-h-6 text-center text-small text-muted">
        {phase === 'rolling' && t('confirm.rolling')}
        {phase === 'done' && t('confirm.done')}
      </p>
      <button
        type="button"
        onClick={press}
        aria-disabled={phase !== 'idle'}
        data-phase={phase}
        className="confirm-btn relative inline-flex min-h-14 w-full items-center justify-center overflow-hidden rounded-md bg-action px-5 text-body font-semibold text-on-action transition-[transform,filter] duration-150 ease-out hover:brightness-105 active:scale-[.98] active:brightness-90 aria-disabled:cursor-progress"
      >
        {phase === 'idle' && <span>{label}</span>}

        {phase !== 'idle' && !reduced && (
          <>
            <span aria-hidden className="confirm-checker" />
            <span aria-hidden className="confirm-ball" />
          </>
        )}

        {phase === 'rolling' && reduced && <CircleNotchIcon aria-label={t('confirm.aria')} size={22} weight="bold" className="spin" />}

        {phase === 'done' && (
          <span className="confirm-done inline-flex items-center gap-2">
            <CheckIcon aria-hidden size={24} weight="bold" />
            {t('confirm.word')}
          </span>
        )}
      </button>
    </div>
  )
}
