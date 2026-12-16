import type { ReactNode } from 'react'
import { CheckCircleIcon, CircleIcon, MoonIcon, SunIcon, UserIcon } from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { Title } from '../components/ui'
import { useStore } from '../state/store'
import { useTheme, type Theme } from '../state/ui'
import { LANGS, useI18n } from '../i18n'

/**
 * The Account tab. There is no sign-in in this prototype, so the profile is a simulated
 * guest. Its job is Preferences: language and light or dark mode.
 */
export default function Account() {
  const { t, lang, setLang } = useI18n()
  const { theme, setTheme } = useTheme()
  const { booking } = useStore()

  return (
    <Page title={t('acc.title')} nav>
      <div className="pt-6">
        <Title>{t('acc.title')}</Title>
      </div>

      <section className="mt-5 flex items-center gap-4 rounded-lg bg-panel p-4 shadow-card">
        <span aria-hidden className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-kit text-on-kit">
          <UserIcon size={30} weight="fill" />
        </span>
        <div className="min-w-0">
          <p className="text-heading font-semibold">{t('acc.guest')}</p>
          {booking && <p>{t('acc.captainOf', { team: booking.teamName || t('team.mine') })}</p>}
          <p className="text-small text-muted">{t('acc.note')}</p>
        </div>
      </section>

      <section aria-labelledby="prefs" className="mt-8">
        <h2 id="prefs" className="text-heading font-semibold">{t('prefs.title')}</h2>

        <fieldset className="mt-4">
          <legend className="font-semibold">{t('prefs.language')}</legend>
          <p className="text-small text-muted">{t('prefs.languageHint')}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {LANGS.map((l) => (
              <Choice key={l.code} name="lang" on={lang === l.code} onPick={() => setLang(l.code)}>
                <span lang={l.code}>{l.name}</span>
              </Choice>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="font-semibold">{t('prefs.appearance')}</legend>
          <p className="text-small text-muted">{t('prefs.appearanceHint')}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(['dark', 'light'] as Theme[]).map((m) => {
              const I = m === 'dark' ? MoonIcon : SunIcon
              return (
                <Choice key={m} name="theme" on={theme === m} onPick={() => setTheme(m)}>
                  <span className="inline-flex items-center gap-2">
                    <I aria-hidden size={22} weight={theme === m ? 'fill' : 'regular'} />
                    {t(m === 'dark' ? 'prefs.dark' : 'prefs.light')}
                  </span>
                </Choice>
              )
            })}
          </div>
        </fieldset>
      </section>
    </Page>
  )
}

/** A radio button drawn as a card: the whole card is the target, the mark shows the choice. */
function Choice({ name, on, onPick, children }: { name: string; on: boolean; onPick: () => void; children: ReactNode }) {
  const Mark = on ? CheckCircleIcon : CircleIcon
  return (
    <label
      className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-md px-4 transition-colors duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action ${
        on ? 'bg-ink text-base font-semibold' : 'bg-raised ring-1 ring-transparent hover:ring-line'
      }`}
    >
      <input type="radio" name={name} checked={on} onChange={onPick} className="sr-only" />
      {children}
      <Mark aria-hidden size={24} weight={on ? 'fill' : 'regular'} className={on ? 'shrink-0' : 'shrink-0 text-muted'} />
    </label>
  )
}
