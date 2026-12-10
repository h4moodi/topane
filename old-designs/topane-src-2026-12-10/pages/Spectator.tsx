import { useParams } from 'react-router';
import { Eye, MapPin } from 'lucide-react';
import { POSITION_LABEL, getPitch, getPlayer } from '../lib/data';
import { useBooking, bookingSlug, confirmedCount } from '../lib/store';
import { formatSlot, longDate } from '../lib/time';
import { FormationPitch } from '../components/FormationPitch';
import { Avatar, Chip, Page, PageHeader } from '../components/ui';
import { DirectionsLink } from './Confirmation';
import { NotFound } from './NotFound';

/** What someone opening a shared match sees: confirmed players only, nothing editable. */
export function Spectator() {
  const { slug } = useParams();
  const booking = useBooking(slug);
  const pitch = getPitch(booking?.pitchId);
  if (!booking || !pitch) return <NotFound />;

  const confirmed = booking.lineup.filter((s) => s.status === 'confirmed');
  // Pending invites are private to the organiser, so spectators see those spots as open.
  const publicLineup = booking.lineup.map((slot) =>
    slot.status === 'confirmed' ? slot : { ...slot, playerId: null, status: 'open' as const, invitedAt: null },
  );

  return (
    <Page>
      <PageHeader title="Spectator match view" backTo={`/lineup/${bookingSlug(booking.id)}`} />

      <div className="mb-4 flex flex-col gap-3">
        <Chip>
          <Eye size={13} aria-hidden="true" /> Public match • Read only
        </Chip>
        <div>
          <h2 className="text-[20px] font-semibold">{pitch.name}</h2>
          <p className="flex items-center gap-1.5 text-[14px] text-mute">
            <MapPin size={14} aria-hidden="true" /> {pitch.address}
          </p>
          <p className="mt-1 text-[15px]">
            {longDate(booking.dateKey)} • {formatSlot(booking.hour)} • {pitch.format}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={confirmed.length === 5 ? 'turf' : 'amber'}>{confirmedCount(booking)}/5 confirmed</Chip>
          <DirectionsLink name={pitch.name} address={pitch.address} />
        </div>
      </div>

      <h2 className="eyebrow mb-2">Home vs away · 1-1-2-1 each side</h2>
      <FormationPitch lineup={publicLineup} matchId={booking.id} />

      <section aria-labelledby="players-h" className="mt-6">
        <h2 id="players-h" className="eyebrow mb-2">
          Who’s playing
        </h2>
        <ul className="card divide-y divide-line">
          {booking.lineup.map((slot) => {
            const player = slot.status === 'confirmed' ? getPlayer(slot.playerId) : undefined;
            return (
              <li key={slot.key} className="flex items-center gap-3 px-4 py-3">
                {player ? (
                  <Avatar name={player.name} size={40} />
                ) : (
                  <span className="size-10 rounded-full border-2 border-dashed border-line" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{player ? player.name : 'To be confirmed'}</p>
                  <p className="text-[13px] text-mute">{POSITION_LABEL[slot.position]}</p>
                </div>
                <span className="numeral text-[15px] text-mute">{slot.position}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </Page>
  );
}
