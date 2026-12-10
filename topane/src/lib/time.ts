// Dates are handled as local calendar days ("YYYY-MM-DD") plus a start hour.
// All formatting uses a fixed locale so the demo reads the same everywhere.

/** Start hours of bookable one-hour slots: 2 PM to the last kick-off at 9 PM. */
export const OPEN_HOURS = [14, 15, 16, 17, 18, 19, 20, 21] as const;
export const AFTERNOON_HOURS: readonly number[] = [14, 15, 16];
export const EVENING_HOURS: readonly number[] = [17, 18, 19, 20, 21];
export const BOOKABLE_DAYS = 5;

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parses a date key strictly. Returns null for anything that is not a real calendar day. */
export function parseDateKey(key: string | undefined): Date | null {
  if (!key) return null;
  const match = DATE_KEY.exec(key);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function isOpenHour(hour: number): boolean {
  return (OPEN_HOURS as readonly number[]).includes(hour);
}

export function parseHour(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,2}$/.test(raw)) return null;
  const hour = Number(raw);
  return isOpenHour(hour) ? hour : null;
}

export function upcomingDays(now: Date = new Date(), count: number = BOOKABLE_DAYS): Date[] {
  return Array.from({ length: count }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
}

export function isBookableDate(key: string, now: Date = new Date()): boolean {
  return upcomingDays(now).some((d) => toDateKey(d) === key);
}

export function slotStart(dateKey: string, hour: number): Date | null {
  const date = parseDateKey(dateKey);
  if (!date) return null;
  date.setHours(hour, 0, 0, 0);
  return date;
}

export function formatHour(hour: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${suffix}`;
}

export function formatSlot(hour: number): string {
  return `${formatHour(hour)} – ${formatHour(hour + 1)}`;
}

const WEEKDAY_SHORT = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const LONG_DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const MEDIUM_DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const MONTH_YEAR = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

export function weekdayShort(d: Date): string {
  return WEEKDAY_SHORT.format(d);
}

export function monthYear(d: Date): string {
  return MONTH_YEAR.format(d);
}

/** "Thursday 29 October 2026" */
export function longDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d ? LONG_DATE.format(d).replace(',', '') : dateKey;
}

/** "Today", "Tomorrow" or "Thu 19 Nov" */
export function relativeDay(dateKey: string, now: Date = new Date()): string {
  const d = parseDateKey(dateKey);
  if (!d) return dateKey;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return MEDIUM_DATE.format(d).replace(',', '');
}

const IQD = new Intl.NumberFormat('en-US');

export function formatIQD(amount: number): string {
  return `${IQD.format(amount)} IQD`;
}

/** FNV-1a. Used only to make the sample availability stable between visits. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Roughly a third of sample slots are taken by other people. */
export function isTakenByOthers(pitchId: string, dateKey: string, hour: number): boolean {
  return hashString(`${pitchId}|${dateKey}|${hour}`) % 100 < 34;
}

/** "TP-291026 074": date of play plus a three-digit reference. */
export function makeBookingId(pitchId: string, dateKey: string, hour: number): string {
  const [y = '', m = '', d = ''] = dateKey.split('-');
  const ref = (hashString(`ref|${pitchId}|${dateKey}|${hour}`) % 900) + 100;
  return `TP-${d}${m}${y.slice(2)} ${ref}`;
}

export type SlotState = 'available' | 'booked' | 'passed' | 'yours';

export interface OwnSlot {
  pitchId: string;
  dateKey: string;
  hour: number;
}

export function slotState(
  pitchId: string,
  dateKey: string,
  hour: number,
  own: readonly OwnSlot[],
  now: Date = new Date(),
): SlotState {
  if (own.some((b) => b.pitchId === pitchId && b.dateKey === dateKey && b.hour === hour)) return 'yours';
  const start = slotStart(dateKey, hour);
  if (!start || start.getTime() <= now.getTime()) return 'passed';
  if (isTakenByOthers(pitchId, dateKey, hour)) return 'booked';
  return 'available';
}

/** The first bookable day that still has a free slot at this pitch. */
export function firstDayWithSpace(pitchId: string, own: readonly OwnSlot[], now: Date = new Date()): string {
  const days = upcomingDays(now).map(toDateKey);
  const withSpace = days.find((key) => OPEN_HOURS.some((h) => slotState(pitchId, key, h, own, now) === 'available'));
  return withSpace ?? days[0] ?? toDateKey(now);
}
