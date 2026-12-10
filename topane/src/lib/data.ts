// Sample data for the demo. Venues, players, ratings and prices are illustrative.

import { hashString } from './time';

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export const POSITION_LABEL: Record<Position, string> = {
  GK: 'Goalkeeper',
  DEF: 'Defender',
  MID: 'Midfielder',
  FWD: 'Forward',
};

export type Amenity = 'Lights' | 'Bibs' | 'Parking' | 'Showers' | 'Water';

export interface Pitch {
  id: string;
  name: string;
  area: string;
  address: string;
  format: '5-a-side' | '7-a-side';
  surface: string;
  pricePerHour: number; // IQD
  rating: number;
  reviews: number;
  distanceKm: number;
  amenities: Amenity[];
  /** Position on the schematic map, in a 400 x 400 box centred on the Citadel. */
  map: { x: number; y: number };
  /** Hue used to tint the card illustration. */
  hue: number;
}

export const PITCHES: readonly Pitch[] = [
  {
    id: 'safeen',
    name: 'Safeen Football Yard',
    area: '100 Meter Road',
    address: '100 Meter Road, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 25000,
    rating: 4.8,
    reviews: 124,
    distanceKm: 2.4,
    amenities: ['Lights', 'Bibs', 'Parking'],
    map: { x: 292, y: 262 },
    hue: 150,
  },
  {
    id: 'akkad',
    name: 'Akkad Ankawa Ground',
    area: 'Ankawa',
    address: 'Ankawa Main Road, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 35000,
    rating: 4.7,
    reviews: 98,
    distanceKm: 3.1,
    amenities: ['Lights', 'Bibs', 'Showers', 'Parking'],
    map: { x: 150, y: 96 },
    hue: 168,
  },
  {
    id: 'shorsh',
    name: 'Shorsh Cage',
    area: 'Shorsh',
    address: 'Shorsh Street, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 20000,
    rating: 4.5,
    reviews: 61,
    distanceKm: 1.6,
    amenities: ['Lights', 'Water'],
    map: { x: 252, y: 178 },
    hue: 140,
  },
  {
    id: 'gulan',
    name: 'Gulan Park Fives',
    area: 'Gulan',
    address: 'Gulan Street, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 30000,
    rating: 4.9,
    reviews: 203,
    distanceKm: 3.8,
    amenities: ['Lights', 'Bibs', 'Showers', 'Parking', 'Water'],
    map: { x: 238, y: 78 },
    hue: 158,
  },
  {
    id: 'bakhtiari',
    name: 'Bakhtiari Turf',
    area: 'Bakhtiari',
    address: 'Bakhtiari Quarter, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 28000,
    rating: 4.6,
    reviews: 77,
    distanceKm: 4.2,
    amenities: ['Lights', 'Bibs', 'Parking'],
    map: { x: 108, y: 176 },
    hue: 146,
  },
  {
    id: 'dreamcity',
    name: 'Dream City Arena',
    area: 'Dream City',
    address: 'Dream City, Erbil, Iraq',
    format: '7-a-side',
    surface: 'Hybrid Grass',
    pricePerHour: 60000,
    rating: 4.9,
    reviews: 156,
    distanceKm: 6.5,
    amenities: ['Lights', 'Bibs', 'Showers', 'Parking', 'Water'],
    map: { x: 62, y: 104 },
    hue: 128,
  },
  {
    id: 'havalan',
    name: 'Havalan Sports Yard',
    area: 'Havalan',
    address: 'Havalan Quarter, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 22000,
    rating: 4.4,
    reviews: 45,
    distanceKm: 5.3,
    amenities: ['Lights', 'Parking'],
    map: { x: 318, y: 132 },
    hue: 162,
  },
  {
    id: 'nishtiman',
    name: 'Nishtiman Rooftop Five',
    area: 'Downtown',
    address: 'Nishtiman Bazaar, Erbil, Iraq',
    format: '5-a-side',
    surface: 'Artificial Turf',
    pricePerHour: 32000,
    rating: 4.7,
    reviews: 112,
    distanceKm: 2.9,
    amenities: ['Lights', 'Bibs', 'Water'],
    map: { x: 188, y: 232 },
    hue: 136,
  },
];

export function getPitch(id: string | undefined): Pitch | undefined {
  return PITCHES.find((p) => p.id === id);
}

export interface Player {
  id: string;
  name: string;
  position: Position;
  rating: number;
  played: number;
  distanceKm: number;
  /** Played with the account holder before. */
  recent: boolean;
}

export const ME: Player = {
  id: 'me',
  name: 'Mohammed Shazad',
  position: 'FWD',
  rating: 4.8,
  played: 21,
  distanceKm: 0,
  recent: false,
};

/** The two friends who are already in when a new match is created. */
export const REGULARS: readonly Player[] = [
  { id: 'rebin', name: 'Rebin Aziz', position: 'GK', rating: 4.6, played: 31, distanceKm: 1.1, recent: true },
  { id: 'dara', name: 'Dara Karim', position: 'MID', rating: 4.7, played: 27, distanceKm: 0.9, recent: true },
];

export const PLAYERS: readonly Player[] = [
  { id: 'soran', name: 'Soran Majid', position: 'MID', rating: 4.7, played: 12, distanceKm: 0.8, recent: false },
  { id: 'hawre', name: 'Hawre Salih', position: 'DEF', rating: 4.9, played: 24, distanceKm: 1.2, recent: false },
  { id: 'zana', name: 'Zana Bakir', position: 'MID', rating: 4.8, played: 18, distanceKm: 1.6, recent: false },
  { id: 'aram', name: 'Aram Hassan', position: 'DEF', rating: 4.5, played: 9, distanceKm: 2.7, recent: false },
  { id: 'bawar', name: 'Bawar Nuri', position: 'FWD', rating: 4.6, played: 15, distanceKm: 2.2, recent: false },
  { id: 'ranj', name: 'Ranj Omer', position: 'GK', rating: 4.4, played: 7, distanceKm: 2.9, recent: false },
  { id: 'karwan', name: 'Karwan Tahir', position: 'DEF', rating: 4.8, played: 8, distanceKm: 2.1, recent: true },
  { id: 'lawan', name: 'Lawan Rashid', position: 'MID', rating: 4.6, played: 6, distanceKm: 2.5, recent: true },
  { id: 'shvan', name: 'Shvan Dler', position: 'FWD', rating: 4.7, played: 14, distanceKm: 3.4, recent: true },
  { id: 'hemn', name: 'Hemn Jalal', position: 'MID', rating: 4.3, played: 4, distanceKm: 4.1, recent: false },
  { id: 'diyar', name: 'Diyar Fuad', position: 'DEF', rating: 4.6, played: 19, distanceKm: 4.8, recent: false },
  { id: 'peshraw', name: 'Peshraw Ghafur', position: 'GK', rating: 4.8, played: 22, distanceKm: 5.2, recent: false },
];

export interface Opponent {
  id: string;
  name: string;
  position: Position;
}

export type OpponentSlot = 'GK' | 'DEF' | 'MID1' | 'MID2' | 'FWD';

export interface OpponentSpot {
  key: OpponentSlot;
  opponent: Opponent;
}

/**
 * Opposition for the away side. Kept apart from the friends list, so nobody can be
 * invited onto both teams. Names are illustrative.
 */
const OPPONENTS: readonly Opponent[] = [
  { id: 'opp-kawa', name: 'Kawa Sherko', position: 'GK' },
  { id: 'opp-nazim', name: 'Nazim Hawrami', position: 'GK' },
  { id: 'opp-sarkawt', name: 'Sarkawt Amin', position: 'DEF' },
  { id: 'opp-balen', name: 'Balen Rostam', position: 'DEF' },
  { id: 'opp-dilshad', name: 'Dilshad Qadir', position: 'MID' },
  { id: 'opp-hogr', name: 'Hogr Latif', position: 'MID' },
  { id: 'opp-nawzad', name: 'Nawzad Ismail', position: 'MID' },
  { id: 'opp-shaho', name: 'Shaho Berzinji', position: 'FWD' },
  { id: 'opp-kaiwan', name: 'Kaiwan Saeed', position: 'FWD' },
];

/** Same 1-1-2-1 as the home side, in pitch order from keeper to forward. */
const OPPONENT_SLOTS: ReadonlyArray<{ key: OpponentSlot; position: Position }> = [
  { key: 'GK', position: 'GK' },
  { key: 'DEF', position: 'DEF' },
  { key: 'MID1', position: 'MID' },
  { key: 'MID2', position: 'MID' },
  { key: 'FWD', position: 'FWD' },
];

/** The away side for one match. It is chosen from the match id, so a match always shows the same opponents. */
export function opponentsFor(matchId: string): OpponentSpot[] {
  const seed = hashString(`opponents|${matchId}`);
  const used = new Map<Position, number>();
  return OPPONENT_SLOTS.flatMap(({ key, position }) => {
    const pool = OPPONENTS.filter((o) => o.position === position);
    const turn = used.get(position) ?? 0;
    used.set(position, turn + 1);
    const opponent = pool.length > 0 ? pool[(seed + turn) % pool.length] : undefined;
    return opponent ? [{ key, opponent }] : [];
  });
}

const ALL_PLAYERS: readonly Player[] = [ME, ...REGULARS, ...PLAYERS];

export function getPlayer(id: string | null | undefined): Player | undefined {
  if (!id) return undefined;
  return ALL_PLAYERS.find((p) => p.id === id);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export type PaymentMethod = 'FastPay' | 'Cash at venue';
export const PAYMENT_METHODS: readonly PaymentMethod[] = ['FastPay', 'Cash at venue'];
