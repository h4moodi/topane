import { Link } from 'react-router';
import { MapPin } from 'lucide-react';
import type { Pitch } from '../lib/data';
import { formatIQD } from '../lib/time';
import { PitchThumb, Rating } from './ui';

export function PitchCard({ pitch, compact = false }: { pitch: Pitch; compact?: boolean }) {
  return (
    <article className="card group relative flex gap-3 p-3 transition-colors duration-150 hover:border-mute min-h-[96px]">
      <PitchThumb hue={pitch.hue} className={`shrink-0 rounded-xl ${compact ? 'h-20 w-24' : 'h-24 w-28'}`} />
      {/* The Link wraps all content so the whole card is one 44+ px tap target. */}
      <Link
        to={`/pitch/${pitch.id}`}
        className="flex min-w-0 flex-1 flex-col min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-chalk focus-visible:ring-offset-2 focus-visible:ring-offset-night"
        aria-label={`${pitch.name}, ${pitch.format}, ${pitch.surface}, ${formatIQD(pitch.pricePerHour)} per hour, ${pitch.distanceKm.toFixed(1)} km away`}
      >
        <h3 className="truncate text-[16px] font-semibold leading-snug">{pitch.name}</h3>
        <p className="truncate text-[13px] text-mute">{pitch.format} • {pitch.surface}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-[13px]">
          <Rating value={pitch.rating} />
          <span className="inline-flex items-center gap-1 text-mute">
            <MapPin size={13} aria-hidden="true" />
            {pitch.distanceKm.toFixed(1)} km
          </span>
          <span className="numeral ml-auto text-[15px] text-chalk">
            {formatIQD(pitch.pricePerHour)}
            <span className="text-[12px] font-normal text-mute">/hr</span>
          </span>
        </div>
      </Link>
    </article>
  );
}
