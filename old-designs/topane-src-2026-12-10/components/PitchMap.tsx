import { useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import type { Pitch } from '../lib/data';
import { useNow, useReducedMotionPref } from '../lib/hooks';
import { scrollToY } from './AppShell';
import { useTopane } from '../lib/store';
import { OPEN_HOURS, firstDayWithSpace, formatHour, formatIQD, formatSlot, relativeDay, slotState } from '../lib/time';
import { PitchCard } from './PitchCard';
import { tabKeys } from './ui';

// --- The schematic map --------------------------------------------------------------

// Erbil grows in rings around the Citadel. Radii are in the map's 400 x 400 box.
const RINGS: ReadonlyArray<{ r: number; label: string }> = [
  { r: 44, label: '30 Meter' },
  { r: 88, label: '60 Meter' },
  { r: 128, label: '100 Meter' },
  { r: 170, label: '120 Meter' },
];
const YOU = { x: 226, y: 214 };

/**
 * Pitches around Erbil's ring roads, one pin per pitch showing its hourly price.
 * Used by the Map tab and by the Map view of Home and Find a pitch, so there is one map.
 */
export function PitchMap({
  pitches,
  openId,
  onOpen,
}: {
  pitches: readonly Pitch[];
  /** The pitch whose sheet is open: its pin is shown selected. */
  openId: string | null;
  onOpen: (pitchId: string) => void;
}) {
  return (
    <div data-pitch-map className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-[22px] border border-line bg-panel">
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id="map-glow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#1c2942" />
            <stop offset="100%" stopColor="#131d31" />
          </radialGradient>
        </defs>
        <rect width="400" height="400" fill="url(#map-glow)" />
        {/* radial roads */}
        {[20, 65, 110, 160, 205, 250, 300, 345].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={200 + Math.cos(rad) * 30}
              y1={200 + Math.sin(rad) * 30}
              x2={200 + Math.cos(rad) * 260}
              y2={200 + Math.sin(rad) * 260}
              stroke="#2b3957"
              strokeWidth="2"
            />
          );
        })}
        {RINGS.map((ring) => (
          <g key={ring.r}>
            <circle cx="200" cy="200" r={ring.r} fill="none" stroke="#33446a" strokeWidth="3" />
            <text x={200 + ring.r * 0.71 + 4} y={200 - ring.r * 0.71 - 4} fill="#9aa7bf" fontSize="9" fontWeight="600">
              {ring.label}
            </text>
          </g>
        ))}
        <circle cx="200" cy="200" r="13" fill="#3a2c22" stroke="#c99a6b" strokeWidth="2" />
        <text x="200" y="226" fill="#c99a6b" fontSize="10" fontWeight="700" textAnchor="middle">
          Citadel
        </text>
        <circle cx={YOU.x} cy={YOU.y} r="11" fill="#4f8cff" fillOpacity="0.2" />
        <circle cx={YOU.x} cy={YOU.y} r="5" fill="#4f8cff" stroke="#f1efe6" strokeWidth="2" />
      </svg>
      <span className="sr-only">Your location is near the Citadel, in the centre of the map.</span>

      <ul aria-label="Pitches on the map">
        {pitches.map((p) => {
          const active = p.id === openId;
          return (
            <li key={p.id} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${p.map.x / 4}%`, top: `${p.map.y / 4}%` }}>
              <button
                type="button"
                onClick={() => onOpen(p.id)}
                aria-haspopup="dialog"
                aria-expanded={active}
                aria-label={`${p.name}, ${formatIQD(p.pricePerHour)} per hour, ${p.distanceKm.toFixed(1)} km away`}
                className="grid min-h-11 min-w-11 place-items-end justify-items-center"
              >
                <motion.span
                  animate={{ scale: active ? 1.25 : 1 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 26 }}
                  className={`numeral origin-bottom rounded-full px-2 py-0.5 text-[12px] shadow-lg shadow-black/40 ${
                    active ? 'bg-bib text-bib-ink' : 'bg-chalk text-night'
                  }`}
                >
                  {Math.round(p.pricePerHour / 1000)}k
                </motion.span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// --- List | Map switch ----------------------------------------------------------------

export type PitchView = 'list' | 'map';
const VIEWS: readonly PitchView[] = ['list', 'map'];

/** Same look as the Matches tab switch. `panelId` is the element that shows the chosen view. */
export function ViewSwitch({
  value,
  onChange,
  panelId,
  label,
  className = '',
}: {
  value: PitchView;
  onChange: (view: PitchView) => void;
  panelId: string;
  label: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={tabKeys(VIEWS, value, onChange, (v) => `${id}-${v}`)}
      className={`relative grid grid-cols-2 rounded-full border border-line bg-panel p-1 ${className}`}
    >
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          id={`${id}-${v}`}
          aria-selected={value === v}
          aria-controls={panelId}
          tabIndex={value === v ? 0 : -1}
          onClick={() => onChange(v)}
          className={`relative min-h-11 rounded-full px-5 text-[14px] font-semibold ${value === v ? 'text-night' : 'text-mute'}`}
        >
          {value === v && (
            <motion.span layoutId={`${id}-pill`} className="absolute inset-0 rounded-full bg-chalk" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />
          )}
          <span className="relative">{v === 'list' ? 'List' : 'Map'}</span>
        </button>
      ))}
    </div>
  );
}

// --- The pin sheet --------------------------------------------------------------------

/** The next few free hours at a pitch: today, or the first day that still has space. */
function nextFreeSlots(pitchId: string, own: Parameters<typeof slotState>[3], now: Date, count = 3) {
  const dateKey = firstDayWithSpace(pitchId, own, now);
  const hours = OPEN_HOURS.filter((h) => slotState(pitchId, dateKey, h, own, now) === 'available').slice(0, count);
  return { dateKey, hours };
}

function SheetBody({ pitch, onClose }: { pitch: Pitch; onClose: () => void }) {
  const now = useNow();
  const own = useTopane((s) => s.bookings);
  const { dateKey, hours } = nextFreeSlots(pitch.id, own, now);
  const day = relativeDay(dateKey, now);
  const sheet = useRef<HTMLDivElement>(null);

  // Focus moves into the sheet when it opens or shows another pitch, so keyboard and
  // screen-reader users land on what they just opened.
  useEffect(() => {
    sheet.current?.focus({ preventScroll: true });
  }, [pitch.id]);

  return (
    <div
      ref={sheet}
      role="dialog"
      aria-label={`${pitch.name}: next free times`}
      tabIndex={-1}
      className="mx-auto w-full max-w-[560px] rounded-t-[24px] border-t border-line bg-night/95 px-4 pb-4 pt-2 shadow-[0_-12px_32px_rgb(0_0_0/0.45)] outline-none backdrop-blur md:rounded-[24px] md:border"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="eyebrow">Selected pitch</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-mute hover:bg-panel-2 hover:text-chalk"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <PitchCard pitch={pitch} compact />
      {hours.length > 0 ? (
        <>
          <p className="eyebrow mt-3">Next free times · {day}</p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {hours.map((h) => (
              <li key={h}>
                <Link
                  to={`/book/${pitch.id}/${dateKey}/${h}`}
                  aria-label={`Book ${formatSlot(h)}, ${day}`}
                  className="flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-panel px-2 text-[14px] font-semibold hover:border-mute"
                >
                  {formatHour(h)}
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-[14px] text-mute">No free times in the next five days.</p>
      )}
      <Link
        to={`/pitch/${pitch.id}`}
        className="mt-1 inline-flex min-h-11 items-center gap-1 text-[14px] font-semibold text-bib hover:underline"
      >
        View all times <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

/**
 * A bottom sheet for the tapped pin: the pitch card, its next free times as one-tap
 * links to Review, and a link to all of its times. It does not block the page: other
 * pins stay tappable and swap its content. Escape or the close button dismisses it and
 * returns focus to the pin.
 */
export function PitchSheet({ pitch, onClose }: { pitch: Pitch | null; onClose: () => void }) {
  const reduced = useReducedMotionPref();
  const container = useRef<HTMLDivElement>(null);
  /** The pin (or other control) that opened the sheet, to return focus to on close. */
  const opener = useRef<HTMLElement | null>(null);
  const open = pitch !== null;
  const pitchId = pitch?.id ?? null;

  // Runs before the sheet takes focus (that happens in a passive effect below it).
  useLayoutEffect(() => {
    if (!pitchId) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !container.current?.contains(active)) opener.current = active;
  }, [pitchId]);

  const close = useCallback(() => {
    const back = opener.current;
    opener.current = null;
    onClose();
    if (back?.isConnected) back.focus({ preventScroll: true });
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  // When the sheet first opens, lift the map so it stays in view above the sheet and the
  // other pins remain tappable. Only scrolls as far as the top bar allows.
  useEffect(() => {
    if (!open) return;
    // A pin click does not focus the pin in every browser, so fall back to the page's map.
    const map = opener.current?.closest('[data-pitch-map]') ?? document.querySelector('[data-pitch-map]');
    const panel = container.current;
    if (!map || !panel) return;
    const sheetTop = window.innerHeight - (parseFloat(getComputedStyle(panel).bottom) || 0) - panel.offsetHeight;
    const topBar = window.matchMedia('(min-width: 768px)').matches ? 64 : 56;
    const rect = map.getBoundingClientRect();
    const lift = Math.min(rect.bottom - (sheetTop - 8), rect.top - topBar - 8);
    if (lift > 0) scrollToY(window.scrollY + lift, !reduced);
    // Only on opening: swapping pitches keeps the page where it is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      {/* Room to scroll the map up above the sheet while it is open. */}
      {open && <div aria-hidden="true" className="h-80" />}
      <AnimatePresence>
        {pitch && (
          <motion.div
            ref={container}
            key="pitch-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-x-0 bottom-16 z-30 md:bottom-4 md:px-4"
          >
            <SheetBody pitch={pitch} onClose={close} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
