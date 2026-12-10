import { useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { PLAYERS, POSITION_LABEL, type Player, type Position } from '../lib/data';
import { useNow } from '../lib/hooks';
import { isUpcoming, sortByKickoff, useTopane, type Booking } from '../lib/store';
import { relativeDay } from '../lib/time';
import { announce } from '../components/AppShell';
import { Avatar, Page, PageHeader, Rating, rowActionClass } from '../components/ui';

type Filter = 'ALL' | Position;
const FILTERS: readonly Filter[] = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];

/** The soonest upcoming match with an open spot this player could take. */
function matchFor(player: Player, bookings: readonly Booking[], now: Date): Booking | undefined {
  return sortByKickoff(bookings).find(
    (b) =>
      isUpcoming(b, now) &&
      !b.lineup.some((s) => s.playerId === player.id) &&
      b.lineup.some((s) => s.status === 'open' && s.position === player.position),
  );
}

function PlayerCard({ player, bookings, now }: { player: Player; bookings: readonly Booking[]; now: Date }) {
  const invite = useTopane((s) => s.invite);
  const pending = bookings.find((b) => isUpcoming(b, now) && b.lineup.some((s) => s.playerId === player.id));
  const target = pending ? undefined : matchFor(player, bookings, now);
  const slot = pending?.lineup.find((s) => s.playerId === player.id);

  // Same row styles as Fill Pitch Spot. Here the states after inviting are status labels, as before.
  let control;
  if (pending && slot) {
    const confirmed = slot.status === 'confirmed';
    control = (
      <span className={rowActionClass(confirmed ? 'in' : 'invited')}>
        {!confirmed && <Check size={16} strokeWidth={2.5} aria-hidden="true" />}
        {confirmed ? 'In your lineup' : 'Invited'} · {relativeDay(pending.dateKey, now)}
      </span>
    );
  } else if (target) {
    control = (
      <button
        type="button"
        onClick={() => {
          if (invite(target.id, player.id)) announce(`Invite sent to ${player.name}`);
        }}
        className={rowActionClass('invite')}
      >
        <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
        Invite to {relativeDay(target.dateKey, now)}
      </button>
    );
  } else {
    control = <span className="text-[13px] text-mute">No open {player.position} spot</span>;
  }

  return (
    <li className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar name={player.name} size={48} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{player.name}</p>
          <p className="text-[13px] text-mute">{POSITION_LABEL[player.position]}</p>
        </div>
        <span className="numeral ml-auto text-[22px] text-mute">{player.position}</span>
      </div>
      <p className="flex flex-wrap gap-x-3 text-[13px] text-mute">
        <Rating value={player.rating} />
        <span>{player.played} played</span>
        <span>{player.distanceKm.toFixed(1)} km away</span>
        {player.recent && <span className="text-chalk">Played with you</span>}
      </p>
      <div>{control}</div>
    </li>
  );
}

export function Players() {
  const now = useNow();
  const bookings = useTopane((s) => s.bookings);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const list = PLAYERS.filter((p) => (filter === 'ALL' || p.position === filter) && (!needle || p.name.toLowerCase().includes(needle))).sort(
    (a, b) => a.distanceKm - b.distanceKm,
  );
  const hasUpcoming = bookings.some((b) => isUpcoming(b, now));

  return (
    <Page className="md:max-w-[880px]">
      <PageHeader title="Players" subtitle="Players near you in Erbil, sorted by distance." />

      <div className="flex flex-col gap-3">
        <label htmlFor="players-search" className="sr-only">
          Search players
        </label>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
          <input
            id="players-search"
            type="search"
            value={query}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search players, friends..."
            className="h-12 w-full rounded-full border border-line-strong bg-panel pl-11 pr-4 text-chalk placeholder:text-mute focus:border-chalk focus:outline-none"
          />
        </div>
        <div role="group" aria-label="Position" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-11 min-w-11 rounded-full border px-4 text-[13px] font-semibold ${
                filter === f ? 'border-chalk bg-chalk text-night' : 'border-line-strong bg-panel text-chalk hover:border-mute'
              }`}
            >
              {f === 'ALL' ? 'All' : f}
            </button>
          ))}
        </div>
        {!hasUpcoming && <p className="text-[13px] text-mute">Book a match to start inviting players.</p>}
      </div>

      {list.length === 0 ? (
        <p className="mt-6 text-mute">No players match that search.</p>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {list.map((p) => (
            <PlayerCard key={p.id} player={p} bookings={bookings} now={now} />
          ))}
        </ul>
      )}
    </Page>
  );
}
