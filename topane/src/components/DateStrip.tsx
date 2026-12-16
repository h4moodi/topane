import { useI18n } from '../i18n'

/** Seven days to choose from. Recognition over recall: the person taps a day, never types one. */
export function DateStrip({
  days,
  value,
  onChange,
}: {
  days: string[]
  value: string
  onChange: (iso: string) => void
}) {
  const { t, dayTop, dayNumber, longDate } = useI18n()
  return (
    <div role="group" aria-label={t('day.group')} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:px-0">
      {days.map((d) => {
        const on = d === value
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            aria-label={longDate(d)}
            onClick={() => onChange(d)}
            className={`flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-lg px-2 transition-colors duration-150 active:scale-[.97] ${
              on ? 'bg-ink text-base' : 'bg-raised text-ink ring-1 ring-transparent hover:ring-line'
            }`}
          >
            <span className={`whitespace-nowrap text-small ${on ? 'font-semibold' : 'text-muted'}`}>{dayTop(d)}</span>
            <span className="text-heading font-semibold leading-tight">{dayNumber(d)}</span>
          </button>
        )
      })}
    </div>
  )
}
