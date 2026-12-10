import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import { Car, Droplets, Lightbulb, MapPin, Shirt, ShowerHead, type LucideIcon } from 'lucide-react';
import { getPitch, type Amenity } from '../lib/data';
import { useNow } from '../lib/hooks';
import { bookingSlug, useTopane } from '../lib/store';
import {
  AFTERNOON_HOURS,
  EVENING_HOURS,
  firstDayWithSpace,
  formatHour,
  formatIQD,
  formatSlot,
  isBookableDate,
  makeBookingId,
  monthYear,
  parseDateKey,
  slotState,
  type SlotState,
} from '../lib/time';
import { ActionBar, Button, Chip, DateStrip, Page, PageHeader, PitchThumb, Rating } from '../components/ui';
import { NotFound } from './NotFound';

const AMENITY_ICON: Record<Amenity, LucideIcon> = {
  Lights: Lightbulb,
  Bibs: Shirt,
  Parking: Car,
  Showers: ShowerHead,
  Water: Droplets,
};

const STATE_NOTE: Record<Exclude<SlotState, 'available'>, string> = {
  booked: 'Booked',
  passed: 'Started',
  yours: 'Your booking',
};

/** A date can arrive from the review screen's "Change" link; it is only used if valid. */
function dateFromState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('date' in state)) return null;
  const date = (state as { date: unknown }).date;
  return typeof date === 'string' && parseDateKey(date) && isBookableDate(date) ? date : null;
}

export function PitchDetail() {
  const { pitchId } = useParams();
  const pitch = getPitch(pitchId);
  const navigate = useNavigate();
  const location = useLocation();
  const now = useNow();
  const own = useTopane((s) => s.bookings);

  const [dateKey, setDateKey] = useState(() =>
    pitch ? (dateFromState(location.state) ?? firstDayWithSpace(pitch.id, own, now)) : '',
  );
  const [hour, setHour] = useState<number | null>(null);

  if (!pitch) return <NotFound />;

  const chosenState = hour === null ? null : slotState(pitch.id, dateKey, hour, own, now);
  const canBook = chosenState === 'available';
  const date = parseDateKey(dateKey);

  const groups: ReadonlyArray<{ label: string; hours: readonly number[] }> = [
    { label: 'Afternoon', hours: AFTERNOON_HOURS },
    { label: 'Evening', hours: EVENING_HOURS },
  ];

  return (
    <Page>
      <PageHeader title="Pitch details" backTo="/pitches" />

      <div className="card overflow-hidden">
        <PitchThumb hue={pitch.hue} className="h-36 w-full" />
        <div className="flex flex-col gap-2 p-4">
          <h2 className="text-[20px] font-semibold leading-tight">{pitch.name}</h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
            <Rating value={pitch.rating} reviews={pitch.reviews} />
            <span className="text-mute">{pitch.distanceKm.toFixed(1)} km away</span>
          </p>
          <p className="flex items-center gap-1.5 text-[14px] text-mute">
            <MapPin size={14} aria-hidden="true" /> {pitch.address}
          </p>
          <p className="text-[14px] text-mute">
            {pitch.format} • {pitch.surface} •{' '}
            <span className="numeral text-[15px] text-chalk">{formatIQD(pitch.pricePerHour)}</span>/hr
          </p>
          <ul className="mt-1 flex flex-wrap gap-2" aria-label="Facilities">
            {pitch.amenities.map((a) => {
              const Icon = AMENITY_ICON[a];
              return (
                <li key={a}>
                  <Chip>
                    <Icon size={13} aria-hidden="true" /> {a}
                  </Chip>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <section aria-labelledby="choose-time" className="mt-7 flex flex-col gap-4">
        <div className="flex items-end justify-between">
          <h2 id="choose-time" className="display text-[28px]">
            Choose your time
          </h2>
          {date && <span className="text-[13px] text-mute">{monthYear(date)}</span>}
        </div>
        <DateStrip
          label="Day"
          value={dateKey}
          now={now}
          onChange={(key) => {
            setDateKey(key);
            setHour(null);
          }}
        />

        {groups.map((group) => (
          <fieldset key={group.label} className="flex flex-col gap-2">
            <legend className="eyebrow mb-2">{group.label}</legend>
            <div className="grid grid-cols-2 gap-2">
              {group.hours.map((h) => {
                const state = slotState(pitch.id, dateKey, h, own, now);
                const selected = hour === h && state === 'available';
                if (state === 'yours') {
                  // Already booked by you: confirmed, so turf green (orange now means selected).
                  return (
                    <Link
                      key={h}
                      to={`/booking/${bookingSlug(makeBookingId(pitch.id, dateKey, h))}`}
                      className="flex min-h-14 flex-col justify-center rounded-xl border border-turf/50 bg-turf/10 px-3 text-left hover:border-turf"
                    >
                      <span className="text-[14px] font-semibold">{formatSlot(h)}</span>
                      <span className="text-[12px] text-turf">{STATE_NOTE.yours}</span>
                    </Link>
                  );
                }
                const taken = state !== 'available';
                // Booked and started hours stay focusable, so keyboard and screen-reader users hear why
                // they can't be picked; activating one does nothing. The selected hour is outlined in
                // orange, not filled, so "Book Now" stays the one orange-filled button on screen.
                return (
                  <button
                    key={h}
                    type="button"
                    aria-disabled={taken || undefined}
                    aria-pressed={taken ? undefined : selected}
                    aria-label={taken ? `${formatHour(h)}, ${STATE_NOTE[state].toLowerCase()}` : undefined}
                    onClick={() => {
                      if (!taken) setHour(h);
                    }}
                    className={`relative flex min-h-14 flex-col justify-center rounded-xl border px-3 text-left transition-colors duration-150 ${
                      taken
                        ? 'slot-struck cursor-not-allowed border-line text-mute'
                        : selected
                          ? 'border-2 border-bib px-[11px]'
                          : 'border-line-strong bg-panel hover:border-mute'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="slot-selected"
                        className="absolute inset-0 rounded-[10px] bg-bib/15"
                        transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                      />
                    )}
                    <span className={`relative text-[14px] font-semibold ${taken ? 'line-through decoration-1' : ''}`}>
                      {formatSlot(h)}
                    </span>
                    <span className={`relative text-[12px] ${selected ? 'font-semibold text-bib' : 'text-mute'}`}>
                      {taken ? STATE_NOTE[state] : selected ? 'Selected' : '1 hour'}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </section>

      <ActionBar
        summary={
          canBook && hour !== null ? (
            <>
              {formatSlot(hour)} • <span className="text-chalk">{formatIQD(pitch.pricePerHour)}</span>
            </>
          ) : (
            'Choose a time to continue'
          )
        }
      >
        <Button disabled={!canBook} onClick={() => hour !== null && navigate(`/book/${pitch.id}/${dateKey}/${hour}`)}>
          Book Now
        </Button>
      </ActionBar>
    </Page>
  );
}
