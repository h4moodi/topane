import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { getPitch } from '../lib/data';
import { useNow } from '../lib/hooks';
import { bookingSlug, isComplete, isUpcoming, sortByKickoff, useTopane, type Booking } from '../lib/store';
import { formatSlot, relativeDay } from '../lib/time';
import { Chip, EmptyState, LinkButton, Page, PageHeader, tabKeys } from '../components/ui';

function SquadMeter({ booking }: { booking: Booking }) {
  return (
    <span className="flex gap-1" aria-hidden="true">
      {booking.lineup.map((slot) => (
        <span
          key={slot.key}
          className={`h-1.5 w-6 rounded-full ${
            slot.status === 'confirmed' ? 'bg-turf' : slot.status === 'invited' ? 'bg-amber' : 'bg-line'
          }`}
        />
      ))}
    </span>
  );
}

function MatchRow({ booking, now, past }: { booking: Booking; now: Date; past: boolean }) {
  const pitch = getPitch(booking.pitchId);
  if (!pitch) return null;
  const confirmed = booking.lineup.filter((s) => s.status === 'confirmed').length;
  return (
    <li>
      <Link
        to={`/lineup/${bookingSlug(booking.id)}`}
        className="card flex items-center gap-4 p-4 transition-colors duration-150 hover:border-mute"
      >
        <div className="w-16 shrink-0 text-center">
          <p className="eyebrow">{relativeDay(booking.dateKey, now)}</p>
          <p className="numeral text-[24px] leading-tight">{formatSlot(booking.hour).split(' – ')[0]}</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{pitch.name}</p>
          <p className="mb-2 text-[13px] text-mute">
            {pitch.format} • {booking.id}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <SquadMeter booking={booking} />
            {past ? (
              <Chip>Played</Chip>
            ) : isComplete(booking) ? (
              <Chip tone="turf">Lineup complete</Chip>
            ) : (
              <Chip tone="amber">{confirmed}/5 confirmed</Chip>
            )}
          </div>
        </div>
        <ChevronRight size={20} className="shrink-0 text-mute" aria-hidden="true" />
      </Link>
    </li>
  );
}

type Tab = 'upcoming' | 'past';
const TABS: readonly Tab[] = ['upcoming', 'past'];

export function Matches() {
  const now = useNow();
  const bookings = useTopane((s) => s.bookings);
  const [tab, setTab] = useState<Tab>('upcoming');
  const sorted = sortByKickoff(bookings);
  const upcoming = sorted.filter((b) => isUpcoming(b, now));
  const past = sorted.filter((b) => !isUpcoming(b, now)).reverse();
  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <Page>
      <PageHeader title="Matches" subtitle="Your bookings and lineups." />

      <div
        role="tablist"
        aria-label="Matches"
        onKeyDown={tabKeys(TABS, tab, setTab, (t) => `tab-${t}`)}
        className="relative mb-5 grid grid-cols-2 rounded-full border border-line bg-panel p-1"
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls="matches-panel"
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            className={`relative min-h-11 rounded-full text-[14px] font-semibold ${tab === t ? 'text-night' : 'text-mute'}`}
          >
            {tab === t && (
              <motion.span layoutId="matches-tab" className="absolute inset-0 rounded-full bg-chalk" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />
            )}
            <span className="relative">
              {t === 'upcoming' ? 'Upcoming' : 'Past'} ({t === 'upcoming' ? upcoming.length : past.length})
            </span>
          </button>
        ))}
      </div>

      <div id="matches-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {list.length === 0 ? (
          <EmptyState
            title={tab === 'upcoming' ? 'No matches booked' : 'No past matches'}
            body={
              tab === 'upcoming'
                ? 'Book a pitch and your match shows up here, with the lineup ready to fill.'
                : 'Matches you have played will be listed here.'
            }
            action={tab === 'upcoming' ? <LinkButton to="/pitches">Find a pitch</LinkButton> : undefined}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {list.map((b) => (
              <MatchRow key={b.id} booking={b} now={now} past={tab === 'past'} />
            ))}
          </ul>
        )}
      </div>
    </Page>
  );
}
