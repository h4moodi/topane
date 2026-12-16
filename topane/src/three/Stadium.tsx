import { lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { CaretDownIcon, PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { prefersReducedMotion } from '../state/ui'
import { useI18n } from '../i18n'

/*
 * The Home layout from the 10 Dec design: a floodlit stadium fills the screen behind the page.
 * As you scroll, the camera drops from the stands to pitch level while the home side passes
 * from the keeper to the forward, who scores. Then the pitch list rises over it as a sheet.
 * The scene (./PitchScene and its helpers) is the 10 Dec code, recoloured to the Floodlit palette.
 */

// three.js is the heaviest part of the app, so it loads after the page is up.
const PitchScene = lazy(() => import('./PitchScene'))

/** Height of the sheet's top that peeks above the tab bar, of the tab bar, and of the header. */
const PEEK_PX = 72
const TAB_BAR_PX = 64
const HEADER_PX = 64

/** Set once the scene has drawn in this session: later visits show it at once instead of fading in. */
let sceneShownBefore = false

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const isDesktop = () => window.matchMedia('(min-width: 768px)').matches

/** Drawn in CSS and SVG: shown while the scene loads and wherever WebGL is unavailable. */
function ScenePoster() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-base [perspective:900px]">
      <div className="absolute left-1/2 top-[34%] w-[150%] max-w-[1400px] -translate-x-1/2 [transform:rotateX(58deg)] md:top-[28%] md:w-[95%]">
        <svg viewBox="0 0 360 220" className="w-full" aria-hidden="true">
          <rect width="360" height="220" fill="#1c7446" />
          {[0, 2, 4, 6, 8, 10].map((i) => (
            <rect key={i} x={i * 30} width="30" height="220" fill="#218251" />
          ))}
          <g fill="none" stroke="#f4f2ea" strokeWidth="1.6" strokeOpacity="0.9">
            <rect x="9" y="9" width="342" height="202" />
            <line x1="180" y1="9" x2="180" y2="211" />
            <circle cx="180" cy="110" r="30" />
            <path d="M9 50 a60 60 0 0 1 0 120" />
            <path d="M351 50 a60 60 0 0 0 0 120" />
          </g>
          <circle cx="180" cy="110" r="5" fill="#f7f5ef" />
        </svg>
      </div>
    </div>
  )
}

/**
 * hero: what sits over the scene on the first screen (always in Night colours, whatever the theme).
 * peek: the sheet's label while it is docked above the tab bar.
 * children: the sheet.
 */
export function Stadium({
  hero,
  peek,
  sheetRef,
  children,
}: {
  hero: ReactNode
  peek: string
  sheetRef: RefObject<HTMLDivElement | null>
  children: ReactNode
}) {
  const { t } = useI18n()
  const [webgl] = useState(hasWebGL)
  const [reduced, setReduced] = useState(prefersReducedMotion)
  const [coarse] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const [contextLost, setContextLost] = useState(false)
  const [ready, setReady] = useState(false)
  const [fadeIn] = useState(() => !sceneShownBefore)
  const [covered, setCovered] = useState(false)
  const [docked, setDocked] = useState(true)
  const [hidden, setHidden] = useState(() => document.visibilityState === 'hidden')
  const [userPaused, setUserPaused] = useState(false)

  const progress = useRef(0)
  const paused = useRef(false)
  /** Set by the scene: asks it to draw a frame. It only renders when something changes. */
  const requestFrame = useRef<(() => void) | null>(null)

  useEffect(() => {
    paused.current = userPaused
  }, [userPaused])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    const onVisibility = () => setHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      mq.removeEventListener('change', on)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  // Scroll drives the camera: 0 at the top of the page, 1 when the sheet starts to rise over the scene.
  useEffect(() => {
    const update = () => {
      const sheet = sheetRef.current
      if (!sheet) return
      const top = sheet.getBoundingClientRect().top
      const tab = isDesktop() ? 0 : TAB_BAR_PX
      const end = top + window.scrollY - (window.innerHeight - tab)
      progress.current = end > 0 ? Math.min(Math.max(window.scrollY / end, 0), 1) : 1
      setDocked(top >= window.innerHeight - tab - 1)
      setCovered(top <= HEADER_PX + PEEK_PX)
      requestFrame.current?.()
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [sheetRef])

  useEffect(() => {
    if (ready) sceneShownBefore = true
  }, [ready])

  /** Brings the whole sheet up under the header: smooth, or in one jump under reduced motion. */
  const openSheet = () => scrollToSheet(sheetRef.current)

  const showScene = webgl && !contextLost
  // Paused, covered by the sheet, or in a background tab: the scene draws nothing at all.
  const running = showScene && !covered && !hidden && !userPaused

  return (
    <>
      {/* The stadium sits behind everything; the sheet scrolls over it. Hidden once the sheet covers it. */}
      <div
        data-theme="dark"
        role="img"
        aria-label={t('hero.scene')}
        className={`fixed inset-0 z-0 ${covered ? 'invisible' : ''}`}
      >
        <ScenePoster />
        {showScene && (
          <div className={`absolute inset-0 ${fadeIn ? 'transition-opacity duration-700' : ''} ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <Suspense fallback={null}>
              <PitchScene
                progress={progress}
                paused={paused}
                requestFrame={requestFrame}
                reduced={reduced}
                running={running}
                onFirstFrame={() => setReady(true)}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-linear-to-t from-base via-base/75 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 start-0 hidden w-[55%] bg-linear-to-r from-base/80 to-transparent md:block rtl:bg-linear-to-l" />
      </div>

      {/* The first screen: stops above the sheet's peeking top (header 64 + tab bar 64 + peek 72). */}
      <section
        data-theme="dark"
        className="relative z-10 flex min-h-[calc(100svh-12.5rem)] flex-col justify-end gap-4 pb-8 pt-4 text-ink md:min-h-[80svh] md:pb-14"
      >
        {/* Only desktop has the idle drift, so only desktop needs a way to stop it. */}
        {showScene && !reduced && !coarse && (
          <button
            type="button"
            onClick={() => setUserPaused((v) => !v)}
            aria-pressed={userPaused}
            className="inline-flex self-end min-h-11 items-center gap-2 rounded-full bg-veil px-4 text-small text-ink ring-1 ring-line hover:bg-panel"
          >
            {userPaused ? <PlayIcon aria-hidden size={16} weight="fill" /> : <PauseIcon aria-hidden size={16} weight="fill" />}
            {t(userPaused ? 'hero.play' : 'hero.pause')}
          </button>
        )}
        {hero}
      </section>

      {/* Scroll room for the camera move. The caption sits where the ball lands. */}
      <section aria-hidden="true" data-theme="dark" className="relative z-10 flex h-[70svh] items-end pb-14 text-ink">
        <p className="max-w-[16ch] text-title font-semibold">{t('hero.caption')}</p>
      </section>

      {/* The sheet's top: docked above the tab bar while the scene plays, so the first screen already
          shows there is more below. Tapping it brings the sheet up; then it rides up as the sheet's edge. */}
      <div
        className="sticky bottom-16 z-20 -mx-4 rounded-t-lg border-t border-divider bg-base md:bottom-0 md:mx-0"
        style={{ height: PEEK_PX }}
      >
        <div className="flex h-full flex-col px-4 md:px-6">
          <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line" />
          <button
            type="button"
            onClick={openSheet}
            tabIndex={docked ? 0 : -1}
            aria-hidden={!docked}
            aria-label={t('hero.open')}
            className={`flex min-h-11 flex-1 items-center justify-between gap-3 text-start transition-opacity duration-150 ${
              docked ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <span className="text-heading font-semibold">{peek}</span>
            <CaretDownIcon aria-hidden size={22} weight="bold" className="shrink-0 text-muted" />
          </button>
        </div>
      </div>

      <div ref={sheetRef} className="relative z-10 -mx-4 bg-base px-4 pb-6 md:mx-0 md:px-6">
        {children}
      </div>
    </>
  )
}

/** Scrolls to the sheet: used by the hero's Search button. */
export function scrollToSheet(sheet: HTMLElement | null) {
  if (!sheet) return
  const y = sheet.getBoundingClientRect().top + window.scrollY - PEEK_PX - HEADER_PX
  window.scrollTo({ top: Math.max(0, y), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}
