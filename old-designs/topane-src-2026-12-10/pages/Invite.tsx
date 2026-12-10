import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Check, Plus, Search, X } from 'lucide-react';
import { PLAYERS, POSITION_LABEL, getPitch, type Player } from '../lib/data';
import { useNow } from '../lib/hooks';
import {
  bookingSlug,
  confirmedCount,
  invitedCount,
  isComplete,
  isUpcoming,
  openPositions,
  useBooking,
  useTopane,
  type Booking,
} from '../lib/store';
import { formatSlot, relativeDay } from '../lib/time';
import { announce } from '../components/AppShell';
import { ActionBar, Avatar, EmptyState, LinkButton, Page, PageHeader, Rating, rowActionClass } from '../components/ui';
import { NotFound } from './NotFound';

type RowState = 'invite' | 'invited' | 'in' | 'filled';

function rowState(booking: Booking, player: Player): RowState {
  const slot = booking.lineup.find((s) => s.playerId === player.id);
  if (slot?.status === 'invited') return 'invited';
  if (slot?.status === 'confirmed') return 'in';
  return booking.lineup.some((s) => s.status === 'open' && s.position === player.position) ? 'invite' : 'filled';
}

function PlayerRow({ booking, player }: { booking: Booking; player: Player }) {
  const invite = useTopane((s) => s.invite);
  const cancelInvite = useTopane((s) => s.cancelInvite);
  const state = rowState(booking, player);

  const action = () => {
    if (state === 'invite' && invite(booking.id, player.id)) announce(`Invite sent to ${player.name}`);
    if (state === 'invited') {
      cancelInvite(booking.id, player.id);
      announce(`Invite to ${player.name} withdrawn`);
    }
  };

  const label: Record<RowState, string> = { invite: 'Invite', invited: 'Invited', in: 'In lineup', filled: 'Spot filled' };

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Avatar name={player.name} size={44} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{player.name}</p>
        <p className="text-[13px] text-mute">{POSITION_LABEL[player.position]}</p>
        <p className="flex flex-wrap gap-x-2 text-[12px] text-mute">
          <Rating value={player.rating} />
          <span>• {player.played} played</span>
          <span>• {player.distanceKm.toFixed(1)} km away</span>
        </p>
      </div>
      <button
        type="button"
        onClick={action}
        disabled={state === 'in' || state === 'filled'}
        aria-pressed={state === 'invited' || state === 'in'}
        aria-label={state === 'invited' ? `Invited ${player.name}. Press to withdraw the invite` : `${label[state]}: ${player.name}`}
        className={rowActionClass(state)}
      >
        {state === 'invite' && <Plus size={16} strokeWidth={2.5} aria-hidden="true" />}
        {state === 'invited' && <Check size={16} strokeWidth={2.5} aria-hidden="true" />}
        {label[state]}
      </button>
    </li>
  );
}

function Group({ title, note, players, booking }: { title: string; note?: string; players: Player[]; booking: Booking }) {
  if (players.length === 0) return null;
  return (
    <section className="mt-6" aria-label={title}>
      <h2 className="eyebrow mb-2 flex justify-between">
        <span>{title}</span>
        {note && <span>{note}</span>}
      </h2>
      <ul className="card divide-y divide-line">
        {players.map((p) => (
          <PlayerRow key={p.id} booking={booking} player={p} />
        ))}
      </ul>
    </section>
  );
}

export function Invite() {
  const { slug } = useParams();
  const booking = useBooking(slug);
  const pitch = getPitch(booking?.pitchId);
  const now = useNow();
  const [query, setQuery] = useState('');

  const needed = booking ? openPositions(booking) : [];
  const neededKey = needed.join(',');

  // Players for an open position come first, then by distance.
  const ranked = useMemo(() => {
    const open = new Set(neededKey.split(','));
    return [...PLAYERS].sort((a, b) => {
      const ao = open.has(a.position) ? 0 : 1;
      const bo = open.has(b.position) ? 0 : 1;
      return ao - bo || a.distanceKm - b.distanceKm;
    });
  }, [neededKey]);

  if (!booking || !pitch) return <NotFound />;
  const s = bookingSlug(booking.id);

  if (!isUpcoming(booking, now) || isComplete(booking)) {
    return (
      <Page>
        <PageHeader title="Fill Pitch Spot" backTo={`/lineup/${s}`} />
        <EmptyState
          title={isComplete(booking) ? 'Your lineup is full' : 'This match has started'}
          body={isComplete(booking) ? 'All five spots are confirmed.' : 'Invites close at kick-off.'}
          action={<LinkButton to={`/lineup/${s}`}>View lineup</LinkButton>}
        />
      </Page>
    );
  }

  const needle = query.trim().toLowerCase();
  const matches = needle
    ? ranked.filter((p) => p.name.toLowerCase().includes(needle) || POSITION_LABEL[p.position].toLowerCase().includes(needle))
    : [];
  const nearby = ranked.filter((p) => !p.recent && p.distanceKm <= 3);
  const recent = ranked.filter((p) => p.recent);
  const lookingFor = needed.length
    ? `Looking for ${[...new Set(needed)].map((p) => POSITION_LABEL[p].toLowerCase()).join(' & ')}`
    : 'Waiting for replies';
  const invited = invitedCount(booking);

  return (
    <Page>
      <PageHeader title="Fill Pitch Spot" subtitle={lookingFor} backTo={`/lineup/${s}`} />
      <p className="-mt-2 mb-4 text-[14px] text-mute">
        {relativeDay(booking.dateKey, now)}, {formatSlot(booking.hour)} • {pitch.name}
      </p>

      <label htmlFor="player-search" className="sr-only">
        Search players or friends
      </label>
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
        <input
          id="player-search"
          type="search"
          value={query}
          maxLength={40}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search players, friends..."
          className="h-12 w-full rounded-full border border-line-strong bg-panel pl-11 pr-12 text-chalk placeholder:text-mute focus:border-chalk focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-mute hover:text-chalk"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {needle ? (
        matches.length ? (
          <Group title="Results" players={matches} booking={booking} />
        ) : (
          <p className="mt-6 text-mute">No players match “{query.trim()}”.</p>
        )
      ) : (
        <>
          <Group title="Suggested players nearby" note="Within 3 km" players={nearby} booking={booking} />
          <Group title="Recent squad mates" players={recent} booking={booking} />
        </>
      )}

      <ActionBar
        summary={
          <>
            Invited {invited} {invited === 1 ? 'player' : 'players'} • {invited ? 'Pending' : 'None pending'} •{' '}
            {confirmedCount(booking)}/5 confirmed
          </>
        }
      >
        <LinkButton to={`/lineup/${s}`}>View Lineup</LinkButton>
      </ActionBar>
    </Page>
  );
}
