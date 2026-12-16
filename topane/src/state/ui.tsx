import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircleIcon, InfoIcon } from '@phosphor-icons/react'

/* ---------------- Theme ---------------- */

export type Theme = 'dark' | 'light'

const ThemeCtx = createContext<{ theme: Theme; setTheme: (t: Theme) => void }>({ theme: 'dark', setTheme: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  )
  const setTheme = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', next === 'dark' ? '#0B1220' : '#F4F1EA')
    try {
      localStorage.setItem('topane-theme', next)
    } catch {
      /* private mode: the choice just isn't remembered */
    }
    setThemeState(next)
  }, [])
  return <ThemeCtx.Provider value={{ theme, setTheme }}>{children}</ThemeCtx.Provider>
}

export const useTheme = () => useContext(ThemeCtx)

/* ---------------- Toasts ---------------- */

type Tone = 'success' | 'info'
type Toast = { id: number; text: string; tone: Tone }

const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(1)
  const timers = useRef<number[]>([])

  const push = useCallback((text: string, tone: Tone = 'info') => {
    const id = next.current++
    setToasts((t) => [...t.slice(-2), { id, text, tone }])
    timers.current.push(window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000))
  }, [])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-[1200] flex flex-col-reverse items-center gap-2 px-4 md:bottom-8"
      >
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircleIcon : InfoIcon
          return (
            <div
              key={t.id}
              className="toast-in flex max-w-md items-center gap-3 rounded-md border border-line bg-panel px-4 py-3 text-body shadow-overlay"
            >
              <Icon aria-hidden size={22} weight="fill" className={t.tone === 'success' ? 'shrink-0 text-success' : 'shrink-0 text-ink'} />
              <span>{t.text}</span>
            </div>
          )
        })}
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)

/* ---------------- Reduced motion ---------------- */

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
