import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ChevronLeft, Info, Star } from 'lucide-react';
import { initials } from '../lib/data';
import { toDateKey, upcomingDays, weekdayShort } from '../lib/time';

type Variant = 'primary' | 'secondary' | 'quiet';

const BUTTON_BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition-[transform,background-color,border-color,opacity] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100';

/** Primary is the one orange-filled action on a screen; every other action is secondary. */
const BUTTON_VARIANT: Record<Variant, string> = {
  primary: 'bg-bib text-bib-ink hover:bg-[#ff7d4d]',
  secondary: 'border border-line-strong bg-panel-2 text-chalk hover:border-mute',
  quiet: 'text-chalk hover:bg-panel-2',
};

export function buttonClass(variant: Variant = 'primary', extra = ''): string {
  return `${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${extra}`;
}

/**
 * Keyboard for a row of tabs (roving tabindex): only the selected tab is in the Tab order;
 * Left and Right arrows move to the previous or next tab and select it, wrapping round,
 * and Home and End jump to the first and last. Put it on the tablist's onKeyDown.
 */
export function tabKeys<T extends string>(
  tabs: readonly T[],
  current: T,
  select: (tab: T) => void,
  idOf: (tab: T) => string,
): (event: KeyboardEvent<HTMLElement>) => void {
  return (event) => {
    const at = tabs.indexOf(current);
    const last = tabs.length - 1;
    const next =
      event.key === 'ArrowRight' ? (at + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (at - 1 + tabs.length) % tabs.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : -1;
    const tab = tabs[next];
    if (tab === undefined) return;
    event.preventDefault();
    select(tab);
    document.getElementById(idOf(tab))?.focus();
  };
}

export type RowAction = 'invite' | 'invited' | 'in' | 'filled';

/**
 * Per-row invite controls, shared by Fill Pitch Spot and Players so both read the same:
 * Invite is secondary with orange text (it is an action, but not the screen's main one),
 * Invited is an amber outline (waiting), In lineup is turf (confirmed).
 */
const ROW_ACTION: Record<RowAction, string> = {
  invite: 'border border-line-strong bg-panel-2 text-bib hover:border-mute',
  invited: 'border border-amber/80 text-amber',
  in: 'border border-turf/50 bg-turf/10 text-turf',
  filled: 'border border-line text-mute',
};

export function rowActionClass(state: RowAction): string {
  return `inline-flex min-h-11 min-w-[104px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed ${ROW_ACTION[state]}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...rest} />;
}

export function LinkButton({
  to,
  variant = 'primary',
  className = '',
  children,
}: {
  to: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} className={buttonClass(variant, className)}>
      {children}
    </Link>
  );
}

/** Narrow reading column used by every screen in the two task flows. */
export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[560px] px-4 pb-10 ${className}`}>{children}</div>;
}

/**
 * True when the previous history entry is a screen of this app. Hash routing numbers
 * its entries from 0 at the first screen the app opened on, so a deep link or a fresh
 * tab sits at 0. The in-memory router (single-file build) has no numbers; there, any
 * screen other than the first was reached by navigating.
 */
function hasInAppPrevious(locationKey: string): boolean {
  const idx: unknown = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof idx === 'number' ? idx > 0 : locationKey !== 'default';
}

export function PageHeader({
  title,
  subtitle,
  backTo,
  trailing,
}: {
  title: string;
  subtitle?: string;
  /** Where Back goes when there is no earlier screen to return to (deep link or fresh tab). */
  backTo?: string;
  trailing?: ReactNode;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <header className="flex items-start gap-3 pb-5 pt-5">
      {backTo !== undefined && (
        <button
          type="button"
          onClick={() => (hasInAppPrevious(location.key) ? navigate(-1) : navigate(backTo))}
          aria-label="Back"
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-chalk hover:bg-panel-2"
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      )}
      <div className="min-w-0 flex-1 pt-1">
        <h1 className="display text-[34px]">{title}</h1>
        {subtitle && <p className="mt-2 text-mute">{subtitle}</p>}
      </div>
      {trailing}
    </header>
  );
}

/** The one committing action of a screen, pinned above the tab bar. */
export function ActionBar({ children, summary }: { children: ReactNode; summary?: ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className="h-28" />
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-night/95 backdrop-blur md:bottom-0">
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2 px-4 py-3">
          {summary && <div className="text-center text-[13px] text-mute">{summary}</div>}
          {children}
        </div>
      </div>
    </>
  );
}

const AVATAR_TONES = ['#2b4a7a', '#5a3f7d', '#2f6b5a', '#7a4a2b', '#6b2f4d', '#3f5f8a'];

export function Avatar({ name, size = 44, highlight = false }: { name: string; size?: number; highlight?: boolean }) {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  const tone = AVATAR_TONES[sum % AVATAR_TONES.length] ?? '#2b4a7a';
  return (
    <span
      aria-hidden="true"
      className="numeral grid shrink-0 place-items-center rounded-full text-chalk"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: tone,
        boxShadow: highlight ? '0 0 0 2px var(--color-night), 0 0 0 4px var(--color-chalk)' : undefined,
      }}
    >
      {initials(name)}
    </span>
  );
}

export function Rating({ value, reviews }: { value: number; reviews?: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <Star size={13} className="fill-amber text-amber" aria-hidden="true" />
      <span>
        <span className="sr-only">Rated </span>
        {value.toFixed(1)}
        {reviews !== undefined && <span className="text-mute"> ({reviews} reviews)</span>}
      </span>
    </span>
  );
}

export function Chip({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'turf' | 'amber' | 'bib' }) {
  const tones = {
    neutral: 'border-line bg-panel-2 text-chalk',
    turf: 'border-turf/40 bg-turf/10 text-turf',
    amber: 'border-amber/40 bg-amber/10 text-amber',
    bib: 'border-bib/50 bg-bib/10 text-bib',
  } as const;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** A small top-down pitch, tinted per venue, standing in for a photo. */
export function PitchThumb({ hue, className = '' }: { hue: number; className?: string }) {
  const a = `hsl(${hue} 46% 30%)`;
  const b = `hsl(${hue} 46% 26%)`;
  return (
    <svg viewBox="0 0 96 72" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="96" height="72" fill={b} />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} x={i * 12} width="12" height="72" fill={a} />
      ))}
      <g fill="none" stroke="#f1efe6" strokeOpacity="0.85" strokeWidth="1.2">
        <rect x="6" y="6" width="84" height="60" rx="1" />
        <line x1="48" y1="6" x2="48" y2="66" />
        <circle cx="48" cy="36" r="9" />
        <path d="M6 22 a14 14 0 0 1 0 28" />
        <path d="M90 22 a14 14 0 0 0 0 28" />
      </g>
    </svg>
  );
}

export function DateStrip({
  value,
  onChange,
  now,
  label,
}: {
  value: string;
  onChange: (dateKey: string) => void;
  now: Date;
  label: string;
}) {
  const days = upcomingDays(now);
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {days.map((d, i) => {
        const key = toDateKey(d);
        const selected = key === value;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(key)}
            className={`flex min-w-[58px] flex-1 flex-col items-center rounded-2xl border px-2 py-2 transition-colors duration-150 ${
              selected ? 'border-chalk bg-chalk text-night' : 'border-line-strong bg-panel text-chalk hover:border-mute'
            }`}
          >
            <span className={`text-[12px] font-medium ${selected ? 'text-night/70' : 'text-mute'}`}>
              {i === 0 ? 'Today' : weekdayShort(d)}
            </span>
            <span className="numeral text-[22px] leading-tight">{String(d.getDate()).padStart(2, '0')}</span>
          </button>
        );
      })}
    </div>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-line bg-panel px-3 py-2.5 text-[13px] text-mute">
      <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-start gap-3 p-5">
      <h2 className="display text-[26px]">{title}</h2>
      <p className="text-mute">{body}</p>
      {action}
    </div>
  );
}
