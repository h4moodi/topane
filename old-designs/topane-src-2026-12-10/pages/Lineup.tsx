import { useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Copy, Eye, UserPlus } from 'lucide-react';
import { ME, POSITION_LABEL, getPitch, getPlayer, type Pitch } from '../lib/data';
import { useCopy, useNow } from '../lib/hooks';
import {
  bookingSlug,
  confirmedCount,
  invitedCount,
  isComplete,
  isUpcoming,
  openPositions,
  useBooking,
  type Booking,
} from '../lib/store';
import { formatSlot, longDate } from '../lib/time';
import { FormationPitch } from '../components/FormationPitch';
import { ActionBar, Avatar, Button, Chip, DemoNote, LinkButton, Page, PageHeader } from '../components/ui';
import { NotFound } from './NotFound';

export function matchSummary(booking: Booking, pitch: Pitch): string {
  const names = booking.lineup.map((slot) => {
    const player = getPlayer(slot.playerId);
    return `${slot.position}: ${slot.status === 'confirmed' && player ? player.name : 'open'}`;
  });
  return [
    `Topane match at ${pitch.name}`,
    `${longDate(booking.dateKey)}, ${formatSlot(booking.hour)}`,
    pitch.address,
    `Lineup (1-1-2-1): ${names.join(', ')}`,
  ].join('\n');
}

export function StatusLine({ booking }: { booking: Booking }) {
  const confirmed = confirmedCount(booking);
  const open = openPositions(booking);
  const waiting = invitedCount(booking);
  return (
    <div className="flex flex-wrap items-center gap-2" aria-live="polite">
      {isComplete(booking) ? (
        <Chip tone="turf">Lineup complete · 5/5 confirmed</Chip>
      ) : (
        <Chip tone="amber">{confirmed}/5 confirmed</Chip>
      )}
      {open.length > 0 && (
        <span className="text-[13px] text-mute">{open.map((p) => `Need ${POSITION_LABEL[p]}`).join(' • ')}</span>
      )}
      {open.length === 0 && waiting > 0 && (
        <span className="text-[13px] text-mute">
          Waiting on {waiting} {waiting === 1 ? 'reply' : 'replies'}
        </span>
      )}
    </div>
  );
}

export function Lineup() {
  const { slug } = useParams();
  const booking = useBooking(slug);
  const pitch = getPitch(booking?.pitchId);
  const now = useNow();
  const [copyState, copy] = useCopy();
  if (!booking || !pitch) return <NotFound />;

  const s = bookingSlug(booking.id);
  const complete = isComplete(booking);
  const upcoming = isUpcoming(booking, now);
  const hadInvites = booking.lineup.some((slot) => slot.status !== 'open' && slot.playerId !== ME.id);

  return (
    <Page>
      <PageHeader
        title={complete ? 'Lineup complete' : 'Match Lineup'}
        subtitle={`${pitch.name} • ${pitch.format}`}
        backTo="/matches"
      />

      <div className="mb-4 flex flex-col gap-2">
        <p className="text-[15px]">
          {longDate(booking.dateKey)}, <span className="font-semibold">{formatSlot(booking.hour)}</span>
        </p>
        <StatusLine booking={booking} />
      </div>

      <h2 className="eyebrow mb-2">Home vs away · 1-1-2-1 each side</h2>
      <FormationPitch
        lineup={booking.lineup}
        matchId={booking.id}
        inviteTo={upcoming && !complete ? `/invite/${s}` : undefined}
      />

      <section aria-labelledby="who" className="mt-6">
        <h2 id="who" className="eyebrow mb-2">
          Who’s playing · {confirmedCount(booking)}/5 confirmed
        </h2>
        <ul className="card divide-y divide-line">
          {booking.lineup.map((slot) => {
            const player = getPlayer(slot.playerId);
            return (
              <li key={slot.key} className="flex items-center gap-3 px-4 py-3">
                {player && slot.status !== 'open' ? (
                  <Avatar name={player.name} size={40} highlight={player.id === ME.id} />
                ) : (
                  <span className="grid size-10 place-items-center rounded-full border-2 border-dashed border-line text-mute" aria-hidden="true">
                    +
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {player && slot.status !== 'open' ? (player.id === ME.id ? `${player.name} (you)` : player.name) : 'Open spot'}
                  </p>
                  <p className="text-[13px] text-mute">{POSITION_LABEL[slot.position]}</p>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={slot.status}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    {slot.status === 'confirmed' && <Chip tone="turf">Confirmed</Chip>}
                    {slot.status === 'invited' && <Chip tone="amber">Invited</Chip>}
                    {slot.status === 'open' && <Chip>Open</Chip>}
                  </motion.span>
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-4 flex flex-col gap-3">
        {complete && hadInvites && <p className="text-[14px] text-turf">Every invitation was accepted. Your team is set.</p>}
        {!upcoming && <DemoNote>This match has already kicked off, so the lineup can no longer change.</DemoNote>}
        {copyState === 'failed' && (
          <p role="alert" className="text-[13px] text-danger">
            Copying was blocked by the browser. Select the details on the spectator page instead.
          </p>
        )}
      </div>

      <ActionBar>
        {complete || !upcoming ? (
          <LinkButton to={`/match/${s}`}>
            <Eye size={18} aria-hidden="true" /> View spectator page
          </LinkButton>
        ) : (
          <LinkButton to={`/invite/${s}`}>
            <UserPlus size={18} aria-hidden="true" /> Invite Players & Fill Spot
          </LinkButton>
        )}
        <Button variant="secondary" onClick={() => copy(matchSummary(booking, pitch))}>
          <Copy size={16} aria-hidden="true" />
          {copyState === 'copied' ? 'Copied' : 'Copy match details'}
        </Button>
      </ActionBar>
    </Page>
  );
}
