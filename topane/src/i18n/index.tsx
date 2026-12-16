// Language: four dictionaries, one context. Choosing a language sets <html lang dir>,
// so the whole layout flips for Sorani and Arabic, and the Arabic-script font and
// line height switch on through CSS (styles.css).

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { en, type Dict, type Key } from './en'
import { ckb } from './ckb'
import { ku } from './ku'
import { ar } from './ar'
import { fromISODate, nextDays } from '../lib/dates'

export type Lang = 'en' | 'ckb' | 'ku' | 'ar'

/** Each language is named in its own script, so a person can find theirs without reading the current one. */
export const LANGS: { code: Lang; name: string; mark: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', name: 'English', mark: 'EN', dir: 'ltr' },
  { code: 'ckb', name: 'کوردی (سۆرانی)', mark: 'کو', dir: 'rtl' },
  { code: 'ku', name: 'Kurdî (Kurmancî)', mark: 'KU', dir: 'ltr' },
  { code: 'ar', name: 'العربية', mark: 'ع', dir: 'rtl' },
]

const DICTS: Record<Lang, Dict> = { en, ckb, ku, ar }
const STORAGE_KEY = 'topane-lang'

export function isLang(v: unknown): v is Lang {
  return v === 'en' || v === 'ckb' || v === 'ku' || v === 'ar'
}

/** Applies a language to the document. Also run before first paint by the script in index.html. */
function applyLang(lang: Lang) {
  const info = LANGS.find((l) => l.code === lang)!
  document.documentElement.lang = lang
  document.documentElement.dir = info.dir
}

type Vars = Record<string, string | number>

export type I18n = {
  lang: Lang
  dir: 'ltr' | 'rtl'
  setLang: (l: Lang) => void
  t: (key: Key, vars?: Vars) => string
  /** "25,000 IQD" */
  iqd: (n: number) => string
  /** "25k IQD", for map pins */
  iqdShort: (n: number) => string
  km: (n: number) => string
  /** "19:00" (hours past midnight wrap: 25 is 01:00) */
  hour: (h: number) => string
  /** "19:00 to 20:00" */
  slot: (h: number) => string
  /** "Today", "Tomorrow" or a short weekday, for the day strip */
  dayTop: (iso: string) => string
  dayNumber: (iso: string) => string
  /** "Fri 19 Dec" */
  shortDate: (iso: string) => string
  /** "Friday 19 December" */
  longDate: (iso: string) => string
  weekdays: () => string[]
  /** "A", "A and B", "A, B and C" */
  join: (items: string[]) => string
}

const LangCtx = createContext<I18n | null>(null)

function initialLang(): Lang {
  const fromDoc = document.documentElement.lang
  return isLang(fromDoc) ? fromDoc : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  const setLang = useCallback((l: Lang) => {
    applyLang(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      /* private mode: the choice just isn't remembered */
    }
    setLangState(l)
  }, [])

  const value = useMemo<I18n>(() => {
    const d = DICTS[lang]
    const rtl = LANGS.find((l) => l.code === lang)!.dir === 'rtl'
    const t = (key: Key, vars?: Vars) => {
      let s = d[key] ?? en[key]
      // In right-to-left text, each inserted value (a Latin pitch name, a number, a time) is
      // wrapped in Unicode isolates so it keeps its own direction and does not pull its
      // neighbours out of order ("Italian Village Court. 3 of 5" stayed in one piece).
      if (vars)
        for (const [k, v] of Object.entries(vars))
          s = s.split(`{${k}}`).join(rtl ? `⁨${v}⁩` : String(v))
      return s
    }
    // Digits stay Western (0 to 9) in every language: prices, times and booking IDs
    // are copied between apps and read the same on receipts. Flagged for checking.
    const num = (n: number) => n.toLocaleString('en-US')
    const hour = (h: number) => `${String(h % 24).padStart(2, '0')}:00`
    const list = (k: Key) => d[k].split(',')
    const wd = (iso: string, k: Key) => list(k)[(fromISODate(iso).getDay() + 6) % 7]
    const mon = (iso: string, k: Key) => list(k)[fromISODate(iso).getMonth()]
    const date = (iso: string, short: boolean) =>
      t(short ? 'date.short' : 'date.long', {
        wd: wd(iso, short ? 'daysShort' : 'daysLong'),
        d: fromISODate(iso).getDate(),
        mon: mon(iso, short ? 'monthsShort' : 'monthsLong'),
      })
    return {
      lang,
      dir: LANGS.find((l) => l.code === lang)!.dir,
      setLang,
      t,
      iqd: (n) => t('iqd', { n: num(n) }),
      iqdShort: (n) => t('iqdShort', { n: Math.round(n / 1000) }),
      km: (n) => t('km', { n: n < 10 ? n.toFixed(1) : Math.round(n) }),
      hour,
      slot: (h) => t('range', { a: hour(h), b: hour(h + 1) }),
      dayTop: (iso) => {
        const [today, tomorrow] = nextDays(2)
        if (iso === today) return t('today')
        if (iso === tomorrow) return t('tomorrow')
        return wd(iso, 'daysShort')
      },
      dayNumber: (iso) => String(fromISODate(iso).getDate()),
      shortDate: (iso) => date(iso, true),
      longDate: (iso) => date(iso, false),
      weekdays: () => list('daysLong'),
      join: (items) =>
        items.length <= 1 ? items.join('') : items.slice(0, -1).join(d.listSep) + d.listAnd + items[items.length - 1],
    }
  }, [lang, setLang])

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

export function useI18n(): I18n {
  const v = useContext(LangCtx)
  if (!v) throw new Error('useI18n must be used inside LanguageProvider')
  return v
}

export type { Key }
