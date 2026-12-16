// Dates travel through the app as local "YYYY-MM-DD" strings.

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** The bookable window: today plus the next six days. */
export function nextDays(count = 7, from = new Date()): string[] {
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)
    out.push(toISODate(d))
  }
  return out
}

/** Use the date from the URL only if it is inside the bookable window. */
export function pickDate(param: string | null, days: string[]): string {
  return param && days.includes(param) ? param : days[0]
}

// Day names, dates and times are written per language in src/i18n/index.tsx.
