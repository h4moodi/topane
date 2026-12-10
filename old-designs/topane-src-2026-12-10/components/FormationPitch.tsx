import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Clock } from 'lucide-react';
import { ME, POSITION_LABEL, getPlayer, opponentsFor } from '../lib/data';
import type { LineupSlot, SlotKey } from '../lib/store';
import { hashString } from '../lib/time';

type Side = 'home' | 'away';

const INK = '#0b1220';
const CHALK = '#f1efe6';
const NAVY = '#1a2947';
const HAIR = '#1b1410';
const BOOT = '#11161f';
const KEEPER_SHIRT = '#f5c04a';
const SKIN = ['#f2cba7', '#d8a27b', '#b07a52', '#7d5033'];

/**
 * The same kits as the 3D pitch on Home: home is blue with navy trim, away is chalk
 * with a dark outline, keepers wear yellow. Orange is kept for actions only.
 */
const KIT: Record<Side, { shirt: string; trim: string; shorts: string; socks: string; number: string; outline: number }> = {
  home: { shirt: '#2f6bdf', trim: NAVY, shorts: NAVY, socks: '#2f6bdf', number: CHALK, outline: 0.55 },
  away: { shirt: CHALK, trim: NAVY, shorts: NAVY, socks: CHALK, number: INK, outline: 0.95 },
};

/** Different numbers per side, so the two teams never look like copies of each other. */
const SHIRT_NUMBER: Record<Side, Record<SlotKey, number>> = {
  home: { GK: 1, DEF: 4, MID1: 8, MID2: 6, FWD: 9 },
  away: { GK: 13, DEF: 3, MID1: 5, MID2: 10, FWD: 11 },
};

/** Home spots as a percentage of the pitch from the top (own goal at the bottom). The away side mirrors them. */
const HOME_SPOT: Record<SlotKey, { x: number; y: number }> = {
  GK: { x: 50, y: 90.5 },
  DEF: { x: 50, y: 74 },
  MID1: { x: 22, y: 66 },
  MID2: { x: 78, y: 66 },
  FWD: { x: 50, y: 58 },
};

function spotFor(key: SlotKey, side: Side): { x: number; y: number } {
  const spot = HOME_SPOT[key];
  return side === 'home' ? spot : { x: spot.x, y: 100 - spot.y };
}

function PitchMarkings() {
  return (
    <svg viewBox="0 0 300 480" className="absolute inset-0 size-full" preserveAspectRatio="none" aria-hidden="true">
      <rect width="300" height="480" fill="#1d6b45" />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} y={i * 60} width="300" height="60" fill="#207249" />
      ))}
      <g fill="none" stroke="#f1efe6" strokeOpacity="0.8" strokeWidth="2">
        <rect x="12" y="12" width="276" height="456" rx="3" />
        <line x1="12" y1="240" x2="288" y2="240" />
        <circle cx="150" cy="240" r="34" />
        <path d="M92 12 a58 58 0 0 0 116 0" />
        <path d="M92 468 a58 58 0 0 1 116 0" />
      </g>
      <circle cx="150" cy="240" r="3" fill="#f1efe6" fillOpacity="0.8" />
    </svg>
  );
}

function KitDot({ side }: { side: Side }) {
  const kit = KIT[side];
  return (
    <span
      className="size-3.5 rounded-full"
      style={{ background: kit.shirt, boxShadow: `inset 0 0 0 2.5px ${kit.trim}` }}
      aria-hidden="true"
    />
  );
}

function TeamKey() {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-mute">
      <span className="inline-flex items-center gap-2">
        <KitDot side="home" />
        <span className="font-semibold text-chalk">Home</span> you and friends
      </span>
      <span className="inline-flex items-center gap-2">
        <KitDot side="away" />
        <span className="font-semibold text-chalk">Away</span> opponents
      </span>
    </div>
  );
}

function firstName(name: string): string {
  return name.split(' ')[0] ?? name;
}

function skinFor(name: string): string {
  return SKIN[hashString(name) % SKIN.length] ?? SKIN[0] ?? '#d8a27b';
}

interface FigureProps {
  side: Side;
  shirtNumber: number;
  name: string;
  keeper: boolean;
  /** An open spot: drawn as a dashed outline rather than in a kit. */
  ghost?: boolean;
}

/** A front-on footballer in a kit: head, shirt with sleeves, shorts, socks and boots. */
function PlayerFigure({ side, shirtNumber, name, keeper, ghost = false }: FigureProps) {
  const kit = KIT[side];
  // Keepers keep the team's shorts and trim, with a yellow shirt and socks (as in 3D).
  const shirt = keeper ? KEEPER_SHIRT : kit.shirt;
  const socks = keeper ? KEEPER_SHIRT : kit.socks;
  const skin = skinFor(name);
  const fill = (colour: string) => (ghost ? 'rgb(11 18 32 / 0.45)' : colour);

  return (
    <svg viewBox="0 0 60 84" className="block h-auto w-full" aria-hidden="true" focusable="false">
      <g
        stroke={ghost ? CHALK : INK}
        strokeOpacity={ghost ? 0.9 : kit.outline}
        strokeWidth={side === 'away' && !ghost ? 1.7 : 1.4}
        strokeLinejoin="round"
        strokeDasharray={ghost ? '3 2.5' : undefined}
      >
        {/* legs, socks, boots */}
        <path d="M18.5 66 H28 L27 79 H19.5 Z" fill={fill(skin)} />
        <path d="M32 66 H41.5 L40.5 79 H33 Z" fill={fill(skin)} />
        <path d="M19.2 72 H27.4 L27.1 80 H19.6 Z" fill={fill(socks)} />
        <path d="M32.6 72 H40.8 L40.4 80 H32.9 Z" fill={fill(socks)} />
        <rect x="16.5" y="79" width="12" height="4.5" rx="2" fill={fill(BOOT)} />
        <rect x="31.5" y="79" width="12" height="4.5" rx="2" fill={fill(BOOT)} />
        {/* shorts */}
        <path d="M16.5 52 H43.5 L45 68 H32.5 L30 60 L27.5 68 H15 Z" fill={fill(kit.shorts)} />
        {/* neck, shirt, head */}
        <rect x="26" y="16" width="8" height="6" fill={fill(skin)} />
        <path
          d="M22 20 L30 24.5 L38 20 L48.5 24 L53 38 L46 41 L43.5 34 V53 H16.5 V34 L14 41 L7 38 L11.5 24 Z"
          fill={fill(shirt)}
        />
        <circle cx="30" cy="10.5" r="8" fill={fill(skin)} />
        <path
          d="M22 10 C21.5 4.5 25.5 2.5 30 2.5 C34.5 2.5 38.5 4.5 38 10 C36.5 7 33.5 6 30 6 C26.5 6 23.5 7 22 10 Z"
          fill={fill(HAIR)}
        />
      </g>
      {/* Navy trim: a V collar and sleeve cuffs, like the 3D kits. */}
      {!ghost && (
        <g fill="none" stroke={kit.trim} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M23.4 21 L30 24.7 L36.6 21" />
          <path d="M51.9 35.4 L45.2 38.4" />
          <path d="M8.1 35.4 L14.8 38.4" />
        </g>
      )}
      {ghost ? (
        <text x="30" y="43" textAnchor="middle" fontSize="16" fontWeight="700" fill={CHALK}>
          +
        </text>
      ) : (
        <text x="30" y="43" textAnchor="middle" className="numeral" fontSize="14" fill={keeper ? INK : kit.number}>
          {shirtNumber}
        </text>
      )}
    </svg>
  );
}

/** One player slot. Positioned by spot, then springs in with a small stagger. */
function Spot({ side, slotKey, delay, children }: { side: Side; slotKey: SlotKey; delay: number; children: ReactNode }) {
  const at = spotFor(slotKey, side);
  return (
    <li className="absolute w-24 -translate-x-1/2 -translate-y-1/2" style={{ left: `${at.x}%`, top: `${at.y}%` }}>
      <motion.div
        className="flex flex-col items-center gap-1 text-center"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26, delay }}
      >
        {children}
      </motion.div>
    </li>
  );
}

interface Props {
  lineup: readonly LineupSlot[];
  /** Seeds the away side, so the same match always shows the same opponents. */
  matchId: string;
  /** When set, open spots become links to the invite screen. Leave unset for the read-only spectator view. */
  inviteTo?: string;
}

export function FormationPitch({ lineup, matchId, inviteTo }: Props) {
  const away = opponentsFor(matchId);
  return (
    <div>
      <TeamKey />
      <div className="@container relative mx-auto aspect-[5/8] w-full max-w-[420px] overflow-hidden rounded-[22px] border border-line">
        <PitchMarkings />
        <ul className="absolute inset-0" aria-label="Players on the pitch">
          {lineup.map((slot, i) => {
            const player = getPlayer(slot.playerId);
            if (slot.status === 'open' || !player) {
              return (
                <Spot key={`home-${slot.key}`} side="home" slotKey={slot.key} delay={0.04 * i}>
                  <OpenSpot slot={slot} inviteTo={inviteTo} />
                </Spot>
              );
            }
            const isMe = player.id === ME.id;
            const invited = slot.status === 'invited';
            return (
              <Spot key={`home-${slot.key}`} side="home" slotKey={slot.key} delay={0.04 * i}>
                <span className={`block w-[clamp(36px,11.5cqw,52px)] ${invited ? 'pulse-amber rounded-xl opacity-80' : ''}`}>
                  <PlayerFigure
                    side="home"
                    shirtNumber={SHIRT_NUMBER.home[slot.key]}
                    name={player.name}
                    keeper={slot.position === 'GK'}
                  />
                </span>
                <span className="rounded-md bg-night/85 px-1.5 py-0.5 leading-tight">
                  <span className={`block max-w-[84px] truncate text-[12px] font-semibold ${invited ? 'text-amber' : ''}`}>
                    {isMe ? 'You' : firstName(player.name)}
                  </span>
                  {/* Waiting on a reply is said in words and an icon, not only by colour, pulse and fade. */}
                  {invited && (
                    <span className="flex items-center justify-center gap-0.5 text-[11px] font-semibold text-amber">
                      <Clock size={11} strokeWidth={2.5} aria-hidden="true" /> Invited
                    </span>
                  )}
                  <span className="sr-only">
                    , home {POSITION_LABEL[slot.position]}, {invited ? 'waiting for reply' : 'confirmed'}
                  </span>
                </span>
              </Spot>
            );
          })}

          {away.map(({ key, opponent }, i) => (
            <Spot key={`away-${key}`} side="away" slotKey={key} delay={0.04 * (lineup.length + i)}>
              <span className="block w-[clamp(36px,11.5cqw,52px)]">
                <PlayerFigure
                  side="away"
                  shirtNumber={SHIRT_NUMBER.away[key]}
                  name={opponent.name}
                  keeper={opponent.position === 'GK'}
                />
              </span>
              <span className="rounded-md bg-night/85 px-1.5 py-0.5 leading-tight">
                <span className="block max-w-[84px] truncate text-[12px] font-semibold">{firstName(opponent.name)}</span>
                <span className="sr-only">
                  , away {POSITION_LABEL[opponent.position]}
                </span>
              </span>
            </Spot>
          ))}
        </ul>
      </div>
    </div>
  );
}

function OpenSpot({ slot, inviteTo }: { slot: LineupSlot; inviteTo?: string }) {
  const figure = (
    <span className="block w-[clamp(36px,11.5cqw,52px)]">
      <PlayerFigure side="home" shirtNumber={SHIRT_NUMBER.home[slot.key]} name="" keeper={slot.position === 'GK'} ghost />
    </span>
  );
  const label = (
    <span className="rounded-md bg-night/85 px-1.5 py-0.5 text-[11px] font-semibold leading-tight">
      Open · {slot.position}
    </span>
  );
  if (!inviteTo) {
    return (
      <>
        {figure}
        {label}
        <span className="sr-only">{POSITION_LABEL[slot.position]} spot is still open</span>
      </>
    );
  }
  return (
    <Link
      to={inviteTo}
      className="flex flex-col items-center gap-1 rounded-xl"
      aria-label={`Open ${POSITION_LABEL[slot.position]} spot. Invite a player`}
    >
      {figure}
      {label}
    </Link>
  );
}
