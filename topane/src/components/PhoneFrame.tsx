import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { BatteryFullIcon, CellSignalFullIcon, WifiHighIcon } from '@phosphor-icons/react'

/*
 * On a computer screen Topane is shown inside a phone, so it looks and behaves like
 * the phone app it is. The phone holds the app in an iframe at phone width: the
 * app's own phone layout, tab bar, scrolling and map all work unchanged inside it.
 * Phones and tablets get the app directly, with no frame.
 */

/** Wide enough and tall enough for the phone, with a mouse or trackpad (not a touch tablet). */
const WIDE = '(min-width: 900px) and (min-height: 640px) and (hover: hover) and (pointer: fine)'

export const inPhoneFrame = typeof window !== 'undefined' && window.self !== window.top

export function useShowPhoneFrame(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(WIDE)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => !inPhoneFrame && window.matchMedia(WIDE).matches,
  )
}

/** The page around the phone: keeps its theme and language in step with the app inside. */
export function PhoneFrame() {
  const [src] = useState(() => location.pathname + location.search + location.hash)

  useEffect(() => {
    // The app saves theme and language in localStorage; the storage event tells this page.
    const onStorage = (e: StorageEvent) => {
      const root = document.documentElement
      if (e.key === 'topane-theme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        root.dataset.theme = e.newValue
        document
          .querySelector('meta[name=theme-color]')
          ?.setAttribute('content', e.newValue === 'dark' ? '#0B1220' : '#F4F1EA')
      }
      if (e.key === 'topane-lang' && e.newValue) {
        root.lang = e.newValue
        root.dir = e.newValue === 'ckb' || e.newValue === 'ar' ? 'rtl' : 'ltr'
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <div className="grid min-h-dvh place-items-center bg-[radial-gradient(1200px_700px_at_50%_-10%,var(--panel),var(--base))] p-8">
      <div className="flex h-[min(844px,calc(100dvh-4rem))] w-[390px] flex-col overflow-hidden rounded-[40px] bg-base shadow-[0_0_0_10px_#05080F,0_0_0_11px_var(--divider),0_40px_90px_-20px_rgb(0_0_0/0.45)]">
        <StatusBar />
        <iframe
          src={src}
          title="Topane"
          className="w-full flex-1 border-0 bg-base"
          // Focus the app straight away, so the keyboard and scroll keys work without a click first.
          onLoad={(e) => e.currentTarget.contentWindow?.focus()}
        />
      </div>
    </div>
  )
}

/** Decorative phone status bar. Device chrome, so it stays left to right in every language. */
function StatusBar() {
  return (
    <div
      aria-hidden
      dir="ltr"
      lang="en"
      className="flex h-11 shrink-0 items-center justify-between bg-base ps-8 pe-7 text-small font-semibold text-ink"
    >
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <CellSignalFullIcon size={17} weight="fill" />
        <WifiHighIcon size={17} weight="bold" />
        <BatteryFullIcon size={22} weight="fill" />
      </span>
    </div>
  )
}

/**
 * Runs inside the phone: keeps the address bar and tab title of the page around it
 * in step with the screen shown, so a refresh or a copied link opens the same screen.
 */
export function PhoneFrameSync() {
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    if (!inPhoneFrame) return
    try {
      window.parent.history.replaceState(null, '', pathname + search + hash)
    } catch {
      /* not our own page around it */
    }
  }, [pathname, search, hash])

  useEffect(() => {
    if (!inPhoneFrame) return
    const sync = () => {
      try {
        window.parent.document.title = document.title
      } catch {
        /* not our own page around it */
      }
    }
    sync()
    const title = document.querySelector('title')
    if (!title) return
    const mo = new MutationObserver(sync)
    mo.observe(title, { childList: true, characterData: true, subtree: true })
    return () => mo.disconnect()
  }, [])

  return null
}
