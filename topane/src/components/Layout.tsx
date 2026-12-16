import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  CaretLeftIcon, CheckIcon, GlobeSimpleIcon, HouseIcon, MapTrifoldIcon, UserCircleIcon, UsersThreeIcon, type Icon,
} from '@phosphor-icons/react'
import { LANGS, useI18n, type Key } from '../i18n'
import { Logo } from './Logo'

type Back = { to: string; label: string }

let firstPage = true

/**
 * Every screen sits in a Page: header (Back, way home, language mark), main content,
 * and on the four top-level screens the tab bar.
 */
export function Page({
  title,
  back,
  nav = false,
  wide = false,
  children,
}: {
  title: string
  back?: Back
  nav?: boolean
  wide?: boolean
  children: ReactNode
}) {
  useEffect(() => {
    // Tab titles show bidi isolates as gaps, so they come out here.
    document.title = `${title.replace(/[⁨⁩]/g, '')}, Topane`
  }, [title])

  useEffect(() => {
    window.scrollTo(0, 0)
    if (firstPage) {
      firstPage = false
      return
    }
    // Move focus to the new screen's title so keyboard and screen reader users know where they are.
    document.querySelector<HTMLElement>('[data-page-title]')?.focus({ preventScroll: true })
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader back={back} />
      <main
        id="main"
        className={`mx-auto w-full flex-1 px-4 md:px-6 ${wide ? 'max-w-6xl' : 'max-w-2xl'} ${nav ? 'pb-28 md:pb-12' : 'pb-12'}`}
      >
        {children}
      </main>
      {nav && <TabBar />}
    </div>
  )
}

/* ---------------- Tabs ---------------- */

type Tab = 'home' | 'map' | 'lineup' | 'account'

const TABS: { id: Tab; to: string; label: Key; icon: Icon }[] = [
  { id: 'home', to: '/', label: 'nav.home', icon: HouseIcon },
  { id: 'map', to: '/map', label: 'nav.map', icon: MapTrifoldIcon },
  { id: 'lineup', to: '/lineup', label: 'nav.lineup', icon: UsersThreeIcon },
  { id: 'account', to: '/account', label: 'nav.account', icon: UserCircleIcon },
]

/** Which tab the current screen belongs to, so the right tab stays marked on every step. */
function useTab(): Tab | null {
  const { pathname, search } = useLocation()
  if (pathname === '/map') return 'map'
  if (pathname.startsWith('/pitch')) return new URLSearchParams(search).get('from') === 'map' ? 'map' : 'home'
  if (pathname === '/' || pathname === '/booked') return 'home'
  if (pathname.startsWith('/lineup') || pathname.startsWith('/watch')) return 'lineup'
  if (pathname === '/account') return 'account'
  return null
}

/**
 * Phone tab bar. The active tab is a filled icon and a bold label (shape and weight,
 * not colour alone), plus aria-current for screen readers.
 */
function TabBar() {
  const { t } = useI18n()
  const tab = useTab()
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-[1000] border-t border-divider bg-veil pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ id, to, label, icon: I }) => {
          const on = tab === id
          return (
            <li key={id} className="flex-1">
              <Link
                to={to}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-small transition-transform active:scale-95 ${
                  on ? 'font-semibold text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <I aria-hidden size={26} weight={on ? 'fill' : 'regular'} />
                {t(label)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function TopNav() {
  const { t } = useI18n()
  const tab = useTab()
  return (
    <nav aria-label={t('nav.main')} className="ms-auto hidden md:block">
      <ul className="flex items-center gap-1">
        {TABS.map(({ id, to, label, icon: I }) => {
          const on = tab === id
          return (
            <li key={id}>
              <Link
                to={to}
                aria-current={on ? 'page' : undefined}
                className={`relative inline-flex min-h-11 items-center gap-2 rounded-md px-3 ${
                  on
                    ? 'font-semibold text-ink after:absolute after:inset-x-3 after:-bottom-[11px] after:h-[3px] after:rounded-full after:bg-ink'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <I aria-hidden size={20} weight={on ? 'fill' : 'regular'} />
                {t(label)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/* ---------------- Header ---------------- */

function AppHeader({ back }: { back?: Back }) {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-[1000] border-b border-divider bg-veil backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-2 md:px-4">
        {back && (
          <Link
            to={back.to}
            aria-label={back.label}
            className="inline-flex min-h-11 items-center gap-1 rounded-md ps-1 pe-3 font-semibold hover:bg-panel"
          >
            <CaretLeftIcon aria-hidden size={22} weight="bold" className="rtl:-scale-x-100" />
            <span>{t('back')}</span>
          </Link>
        )}
        <Link
          to="/"
          aria-label={t('app.homeAria')}
          className={`inline-flex min-h-11 items-center rounded-md px-2 ${back ? 'max-sm:hidden' : ''}`}
        >
          <Logo />
        </Link>
        <TopNav />
        <LanguageMark />
      </div>
    </header>
  )
}

/**
 * The language mark: a globe and the current language's short mark. Opens a short list
 * of the four languages, each written in its own script. The same choice lives in
 * Account, Preferences.
 */
function LanguageMark() {
  const { t, lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const current = LANGS.find((l) => l.code === lang)!

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrap} className="relative ms-auto md:ms-2">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t('lang.mark', { name: current.name })}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-3 font-semibold transition-colors ${
          open ? 'border-ink bg-panel' : 'border-line hover:border-ink'
        }`}
      >
        <GlobeSimpleIcon aria-hidden size={20} weight={open ? 'fill' : 'regular'} />
        <span lang={lang}>{current.mark}</span>
      </button>
      {open && (
        <div
          id={listId}
          className="toast-in absolute end-0 top-full mt-2 w-60 rounded-lg border-2 border-line bg-panel p-1.5 shadow-overlay"
        >
          <p className="px-3 pb-1 pt-2 text-small text-muted">{t('lang.menu')}</p>
          <ul>
            {LANGS.map((l) => {
              const on = l.code === lang
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    lang={l.code}
                    aria-current={on ? 'true' : undefined}
                    onClick={() => {
                      setLang(l.code)
                      setOpen(false)
                      button.current?.focus()
                    }}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-md px-3 text-start hover:bg-base ${
                      on ? 'font-semibold' : ''
                    }`}
                  >
                    {l.name}
                    {on && <CheckIcon aria-hidden size={20} weight="bold" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Sticky bottom bar that holds a screen's one main button. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-[900] -mx-4 mt-8 border-t border-divider bg-veil px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:-mx-6 md:px-6">
      {children}
    </div>
  )
}
