import { useCallback, useEffect, useId, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { motion } from 'motion/react';
import { Clock, Navigation } from 'lucide-react';
import { getPitch } from '../lib/data';
import { useReducedMotionPref } from '../lib/hooks';
import { bookingSlug, useBooking } from '../lib/store';
import { formatIQD, formatSlot, longDate } from '../lib/time';
import { ActionBar, Chip, LinkButton, Page, PageHeader, buttonClass } from '../components/ui';
import { NotFound } from './NotFound';

export function directionsUrl(name: string, address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`;
}

export function DirectionsLink({ name, address }: { name: string; address: string }) {
  return (
    <a
      href={directionsUrl(name, address)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClass('secondary', 'min-h-11 px-4 text-[14px]')}
    >
      <Navigation size={15} aria-hidden="true" /> Get directions
      <span className="sr-only"> (opens Google Maps)</span>
    </a>
  );
}

/** The tick draws in 0.8 s; the celebration starts once it has. */
const TICK_DONE_S = 0.85;

function CheckMark() {
  return (
    <svg viewBox="0 0 64 64" className="relative z-10 size-20" aria-hidden="true">
      <motion.circle
        cx="32"
        cy="32"
        r="29"
        fill="none"
        stroke="var(--color-turf)"
        strokeWidth="3"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      />
      <motion.path
        d="M20 33 l8 8 l16 -18"
        fill="none"
        stroke="var(--color-turf)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, delay: 0.45, ease: 'easeOut' }}
      />
    </svg>
  );
}

// --- Celebration: once per booking ----------------------------------------------------

const CELEBRATED_KEY = 'topane-celebrated-v1';

/** Bookings whose celebration has already been handled, as "slug@createdAt", so a re-booking after a reset counts as new. */
function readCelebrated(): string[] {
  try {
    const raw: unknown = JSON.parse(globalThis.localStorage?.getItem(CELEBRATED_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function markCelebrated(id: string): void {
  try {
    const list = readCelebrated().filter((v) => v !== id);
    globalThis.localStorage?.setItem(CELEBRATED_KEY, JSON.stringify([...list, id].slice(-50)));
  } catch {
    /* nothing saved: at worst it plays again */
  }
}

/** Review marks the confirmation it opens after paying; any other way here is a revisit. */
function cameFromPayment(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { justBooked?: unknown }).justBooked === true;
}

/** A classic black-and-white ball: a centre panel, five half-seen panels round the edge, and seams. */
function Football({ size }: { size: number }) {
  // A plain id: React's generated ids can hold characters that a url(#...) reference rejects.
  const clip = `ball-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const pentagon = (cx: number, cy: number, r: number, turn: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = ((turn + i * 72) * Math.PI) / 180;
      return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
    }).join(' ');
  // Seams leave the centre panel's corners; the rim panels sit between them, a corner facing in.
  const corners = Array.from({ length: 5 }, (_, i) => ((-90 + i * 72) * Math.PI) / 180);
  return (
    <svg viewBox="-24 -24 48 48" width={size} height={size} className="block">
      <defs>
        <clipPath id={clip}>
          <circle r="20.5" />
        </clipPath>
      </defs>
      <circle r="22" fill="#f1efe6" />
      <g clipPath={`url(#${clip})`} fill="#1b2335" stroke="#1b2335" strokeWidth="1.2" strokeLinejoin="round">
        <polygon points={pentagon(0, 0, 6.5, -90)} />
        {corners.map((a) => {
          const mid = a + Math.PI / 5;
          return (
            <g key={a}>
              <line x1={Math.cos(a) * 6.5} y1={Math.sin(a) * 6.5} x2={Math.cos(a) * 13.5} y2={Math.sin(a) * 13.5} />
              <polygon points={pentagon(Math.cos(mid) * 20, Math.sin(mid) * 20, 5.6, (mid * 180) / Math.PI + 180)} />
            </g>
          );
        })}
      </g>
      {/* A chalk rim keeps the silhouette round against the night background. */}
      <circle r="21.2" fill="none" stroke="#f1efe6" strokeWidth="1.8" />
      <circle r="22" fill="none" stroke="#9aa7bf" strokeOpacity="0.5" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Rolls once across the row of the tick, left to right in about a second, spinning as
 * it would on grass. It sits behind the tick and takes no pointer events, so nothing
 * on the screen waits for it or is hidden by it.
 */
const ROLL_S = 1;

function CelebrationBall({ onDone }: { onDone: () => void }) {
  const size = 40;
  const [width] = useState(() => window.innerWidth);
  const distance = width + size * 2;
  const turns = (distance / (Math.PI * size)) * 360;
  // Removed on a timer rather than on the animation's end event, which also fires when an
  // animation is stopped early (as React's development mode does once on mount).
  useEffect(() => {
    const id = window.setTimeout(onDone, (TICK_DONE_S + ROLL_S) * 1000 + 100);
    return () => window.clearTimeout(id);
  }, [onDone]);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-2 z-0 h-20 w-screen -translate-x-1/2 overflow-hidden">
      <motion.div
        className="absolute top-1/2"
        style={{ left: -size, marginTop: -size / 2 }}
        initial={{ x: 0, rotate: 0 }}
        animate={{ x: distance, rotate: turns }}
        transition={{ delay: TICK_DONE_S, duration: ROLL_S, ease: [0.3, 0.1, 0.45, 1] }}
      >
        <Football size={size} />
      </motion.div>
    </div>
  );
}

export function Confirmation() {
  const { slug } = useParams();
  const location = useLocation();
  const booking = useBooking(slug);
  const pitch = getPitch(booking?.pitchId);
  const reduced = useReducedMotionPref();
  const celebrationId = booking ? `${bookingSlug(booking.id)}@${booking.createdAt}` : null;

  // Decided once, when the screen opens: only straight after paying, only the first time
  // for this booking, and never with Reduce motion on (system or Account setting).
  const [celebrate, setCelebrate] = useState(
    () => !!celebrationId && cameFromPayment(location.state) && !reduced && !readCelebrated().includes(celebrationId),
  );
  const endCelebration = useCallback(() => setCelebrate(false), []);
  // Whatever happened (played, or skipped for reduced motion), later visits and refreshes stay still.
  useEffect(() => {
    if (celebrationId && cameFromPayment(location.state)) markCelebrated(celebrationId);
  }, [celebrationId, location.state]);

  if (!booking || !pitch) return <NotFound />;
  const cash = booking.method === 'Cash at venue';

  return (
    <Page>
      <PageHeader title="Your booking" backTo="/matches" />

      <div className="relative flex flex-col items-center gap-2 pb-6 pt-2 text-center">
        {celebrate && !reduced && <CelebrationBall onDone={endCelebration} />}
        <CheckMark />
        <h2 className="display mt-2 text-[40px]">Booking Confirmed!</h2>
        <p className="text-mute">The pitch is yours. Make it a great game.</p>
      </div>

      <div className="flex flex-col gap-3">
        <section aria-label="Venue" className="card flex flex-col gap-3 p-4">
          <div>
            <h3 className="text-[17px] font-semibold">{pitch.name}</h3>
            <p className="text-[14px] text-mute">{pitch.address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DirectionsLink name={pitch.name} address={pitch.address} />
          </div>
        </section>

        <section aria-label="Time" className="card flex items-start gap-3 p-4">
          <Clock size={18} className="mt-0.5 text-mute" aria-hidden="true" />
          <div>
            <p className="font-semibold">{formatSlot(booking.hour)}</p>
            <p className="text-[14px] text-mute">
              {longDate(booking.dateKey)} • 1 hour • {pitch.format}
            </p>
          </div>
        </section>

        {/* Cash has not been paid yet, so it is never shown as paid: amber, with what is still due. */}
        <section aria-label="Payment" className="card p-4">
          <dl className="grid grid-cols-[1fr_auto] items-center gap-y-2 text-[15px]">
            <dt className="text-mute">{cash ? 'Payment' : 'Paid with'}</dt>
            <dd className="flex items-center gap-2">
              {booking.method}
              <Chip tone={cash ? 'amber' : 'turf'}>{cash ? 'Pay at venue' : 'Payment success'}</Chip>
            </dd>
            <dt className="text-mute">Total</dt>
            <dd className="numeral text-[17px]">{formatIQD(booking.total)}</dd>
            <dt className="text-mute">Booking ID</dt>
            <dd className="numeral text-[17px] tracking-wide">{booking.id}</dd>
          </dl>
          {cash && (
            <p className="mt-3 border-t border-line pt-3 text-[15px] font-semibold text-amber">
              {formatIQD(booking.total)} due at the venue
            </p>
          )}
        </section>

        <section aria-labelledby="squad-h" className="card flex flex-col gap-1 p-4">
          <h3 id="squad-h" className="text-[17px] font-semibold">
            Your pitch is reserved! Ready to build your squad?
          </h3>
          <p className="text-[14px] text-mute">Two friends are already in. Fill the last spots from players nearby.</p>
        </section>
      </div>

      <ActionBar>
        <LinkButton to={`/lineup/${bookingSlug(booking.id)}`}>Set Up Match Lineup</LinkButton>
      </ActionBar>
    </Page>
  );
}
