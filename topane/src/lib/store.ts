import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { ME, PAYMENT_METHODS, REGULARS, getPitch, getPlayer, type PaymentMethod, type Position } from './data';
import { isBookableDate, isOpenHour, makeBookingId, parseDateKey, slotStart, slotState } from './time';

export type SlotKey = 'GK' | 'DEF' | 'MID1' | 'MID2' | 'FWD';
export type SlotStatus = 'open' | 'invited' | 'confirmed';

export interface LineupSlot {
  key: SlotKey;
  position: Position;
  playerId: string | null;
  status: SlotStatus;
  invitedAt: number | null;
}

export interface Booking {
  id: string;
  pitchId: string;
  dateKey: string;
  hour: number;
  total: number;
  method: PaymentMethod;
  createdAt: number;
  lineup: LineupSlot[];
}

export type MotionSetting = 'system' | 'reduced';

/** 1-1-2-1: keeper, one defender, two midfielders, one forward. */
const FORMATION: ReadonlyArray<{ key: SlotKey; position: Position }> = [
  { key: 'GK', position: 'GK' },
  { key: 'DEF', position: 'DEF' },
  { key: 'MID1', position: 'MID' },
  { key: 'MID2', position: 'MID' },
  { key: 'FWD', position: 'FWD' },
];

function startingLineup(): LineupSlot[] {
  const seeded: Partial<Record<SlotKey, string>> = {
    GK: REGULARS[0]?.id,
    MID1: REGULARS[1]?.id,
    FWD: ME.id,
  };
  return FORMATION.map(({ key, position }) => {
    const playerId = seeded[key] ?? null;
    return { key, position, playerId, status: playerId ? 'confirmed' : 'open', invitedAt: null };
  });
}

export type CreateResult = { ok: true; id: string } | { ok: false; reason: string };

interface Actions {
  createBooking: (pitchId: string, dateKey: string, hour: number, method: PaymentMethod) => CreateResult;
  invite: (bookingId: string, playerId: string) => boolean;
  cancelInvite: (bookingId: string, playerId: string) => void;
  acceptInvite: (bookingId: string, playerId: string) => void;
  setMotion: (motion: MotionSetting) => void;
  reset: () => void;
}

interface Persisted {
  bookings: Booking[];
  motion: MotionSetting;
}

export type TopaneState = Persisted & Actions;

const initial: Persisted = { bookings: [], motion: 'system' };

// --- Reading saved state -----------------------------------------------------
// Whatever is in browser storage is treated as untrusted input: it may be from
// an older build, hand-edited, or corrupt. Anything that does not match the
// expected shape is dropped rather than rendered.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeLineup(raw: unknown): LineupSlot[] | null {
  if (!Array.isArray(raw) || raw.length !== FORMATION.length) return null;
  const seenPlayers = new Set<string>();
  const slots: LineupSlot[] = [];
  for (const [i, spec] of FORMATION.entries()) {
    const item: unknown = raw[i];
    if (!isRecord(item) || item.key !== spec.key || item.position !== spec.position) return null;
    const status = item.status;
    if (status !== 'open' && status !== 'invited' && status !== 'confirmed') return null;
    if (status === 'open') {
      slots.push({ ...spec, playerId: null, status, invitedAt: null });
      continue;
    }
    const player = typeof item.playerId === 'string' ? getPlayer(item.playerId) : undefined;
    if (!player || player.position !== spec.position || seenPlayers.has(player.id)) return null;
    seenPlayers.add(player.id);
    const invitedAt = typeof item.invitedAt === 'number' && Number.isFinite(item.invitedAt) ? item.invitedAt : null;
    slots.push({ ...spec, playerId: player.id, status, invitedAt: status === 'invited' ? (invitedAt ?? 0) : null });
  }
  return slots;
}

function sanitizeBooking(raw: unknown): Booking | null {
  if (!isRecord(raw)) return null;
  const { pitchId, dateKey, hour, method, createdAt } = raw;
  if (typeof pitchId !== 'string' || typeof dateKey !== 'string' || typeof hour !== 'number') return null;
  const pitch = getPitch(pitchId);
  if (!pitch || !parseDateKey(dateKey) || !isOpenHour(hour)) return null;
  if (typeof method !== 'string' || !(PAYMENT_METHODS as readonly string[]).includes(method)) return null;
  const lineup = sanitizeLineup(raw.lineup);
  if (!lineup) return null;
  return {
    // Id and total are derived, never trusted from storage.
    id: makeBookingId(pitchId, dateKey, hour),
    pitchId,
    dateKey,
    hour,
    total: pitch.pricePerHour,
    method: method as PaymentMethod,
    createdAt: typeof createdAt === 'number' && Number.isFinite(createdAt) ? createdAt : 0,
    lineup,
  };
}

export function sanitizePersisted(raw: unknown): Persisted {
  if (!isRecord(raw)) return initial;
  const bookings: Booking[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw.bookings)) {
    for (const item of raw.bookings.slice(0, 50)) {
      const booking = sanitizeBooking(item);
      if (booking && !seen.has(booking.id)) {
        seen.add(booking.id);
        bookings.push(booking);
      }
    }
  }
  return { bookings, motion: raw.motion === 'reduced' ? 'reduced' : 'system' };
}

/** Storage that never throws: private mode, sandboxed frames and quota errors all degrade to "nothing saved". */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return globalThis.localStorage?.getItem(name) ?? null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      globalThis.localStorage?.setItem(name, value);
    } catch {
      /* keep running without persistence */
    }
  },
  removeItem: (name) => {
    try {
      globalThis.localStorage?.removeItem(name);
    } catch {
      /* nothing to remove */
    }
  },
};

function updateBooking(bookings: Booking[], id: string, change: (b: Booking) => Booking): Booking[] {
  return bookings.map((b) => (b.id === id ? change(b) : b));
}

export const useTopane = create<TopaneState>()(
  persist(
    (set, get) => ({
      ...initial,

      createBooking: (pitchId, dateKey, hour, method) => {
        const pitch = getPitch(pitchId);
        if (!pitch) return { ok: false, reason: 'That pitch is not available.' };
        if (!parseDateKey(dateKey) || !isBookableDate(dateKey) || !isOpenHour(hour)) {
          return { ok: false, reason: 'That time is outside the booking window.' };
        }
        if (!PAYMENT_METHODS.includes(method)) return { ok: false, reason: 'Choose a payment method.' };
        const state = slotState(pitchId, dateKey, hour, get().bookings);
        if (state === 'yours') return { ok: false, reason: 'You have already booked this slot.' };
        if (state === 'passed') return { ok: false, reason: 'That time has already started. Choose a later slot.' };
        if (state !== 'available') return { ok: false, reason: 'This slot has just been taken. Choose another time.' };

        const booking: Booking = {
          id: makeBookingId(pitchId, dateKey, hour),
          pitchId,
          dateKey,
          hour,
          total: pitch.pricePerHour,
          method,
          createdAt: Date.now(),
          lineup: startingLineup(),
        };
        set((s) => ({ bookings: [...s.bookings, booking] }));
        return { ok: true, id: booking.id };
      },

      invite: (bookingId, playerId) => {
        const player = getPlayer(playerId);
        const booking = get().bookings.find((b) => b.id === bookingId);
        if (!player || !booking) return false;
        if (booking.lineup.some((s) => s.playerId === playerId)) return false;
        const target = booking.lineup.find((s) => s.status === 'open' && s.position === player.position);
        if (!target) return false;
        set((s) => ({
          bookings: updateBooking(s.bookings, bookingId, (b) => ({
            ...b,
            lineup: b.lineup.map((slot) =>
              slot.key === target.key ? { ...slot, playerId, status: 'invited', invitedAt: Date.now() } : slot,
            ),
          })),
        }));
        return true;
      },

      cancelInvite: (bookingId, playerId) =>
        set((s) => ({
          bookings: updateBooking(s.bookings, bookingId, (b) => ({
            ...b,
            lineup: b.lineup.map((slot) =>
              slot.playerId === playerId && slot.status === 'invited'
                ? { ...slot, playerId: null, status: 'open', invitedAt: null }
                : slot,
            ),
          })),
        })),

      acceptInvite: (bookingId, playerId) =>
        set((s) => ({
          bookings: updateBooking(s.bookings, bookingId, (b) => ({
            ...b,
            lineup: b.lineup.map((slot) =>
              slot.playerId === playerId && slot.status === 'invited'
                ? { ...slot, status: 'confirmed', invitedAt: null }
                : slot,
            ),
          })),
        })),

      setMotion: (motion) => set({ motion }),

      reset: () => set({ ...initial }),
    }),
    {
      name: 'topane-demo-v1',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s): Persisted => ({ bookings: s.bookings, motion: s.motion }),
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
    },
  ),
);

// --- Derived values ----------------------------------------------------------

const SLUG = /^TP-\d{6}-\d{3}$/;

/** Booking ids read "TP-291026 074"; in a route they become "TP-291026-074". */
export function bookingSlug(id: string): string {
  return id.replace(/\s+/g, '-');
}

export function useBooking(slug: string | undefined): Booking | undefined {
  return useTopane((s) => (slug && SLUG.test(slug) ? s.bookings.find((b) => bookingSlug(b.id) === slug) : undefined));
}

export function confirmedCount(b: Booking): number {
  return b.lineup.filter((s) => s.status === 'confirmed').length;
}

export function invitedCount(b: Booking): number {
  return b.lineup.filter((s) => s.status === 'invited').length;
}

export function openPositions(b: Booking): Position[] {
  return b.lineup.filter((s) => s.status === 'open').map((s) => s.position);
}

/** Positions that still lack a confirmed player (open or waiting on an invite). */
export function unconfirmedPositions(b: Booking): Position[] {
  return b.lineup.filter((s) => s.status !== 'confirmed').map((s) => s.position);
}

export function isComplete(b: Booking): boolean {
  return confirmedCount(b) === b.lineup.length;
}

export function isUpcoming(b: Booking, now: Date = new Date()): boolean {
  const start = slotStart(b.dateKey, b.hour);
  return !!start && start.getTime() + 3_600_000 > now.getTime();
}

export function sortByKickoff(bookings: readonly Booking[]): Booking[] {
  return [...bookings].sort((a, b) => {
    const at = slotStart(a.dateKey, a.hour)?.getTime() ?? 0;
    const bt = slotStart(b.dateKey, b.hour)?.getTime() ?? 0;
    return at - bt;
  });
}
