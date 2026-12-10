import { describe, expect, it } from 'vitest';
import {
  firstDayWithSpace,
  formatSlot,
  isBookableDate,
  makeBookingId,
  parseDateKey,
  parseHour,
  slotState,
  toDateKey,
} from './time';
import { bookingSlug, sanitizePersisted } from './store';
import { opponentsFor } from './data';

const NOW = new Date(2026, 9, 29, 10, 0); // Thu 29 Oct 2026, 10:00

describe('dates and hours', () => {
  it('rejects malformed or impossible dates', () => {
    expect(parseDateKey('2026-02-30')).toBeNull();
    expect(parseDateKey('2026-2-3')).toBeNull();
    expect(parseDateKey('../etc')).toBeNull();
    expect(parseDateKey('2026-10-29')?.getDate()).toBe(29);
  });

  it('accepts only opening hours as whole numbers', () => {
    expect(parseHour('19')).toBe(19);
    expect(parseHour('9')).toBeNull();
    expect(parseHour('19.5')).toBeNull();
    expect(parseHour('1e1')).toBeNull();
    expect(parseHour(undefined)).toBeNull();
  });

  it('limits booking to the next five days', () => {
    expect(isBookableDate('2026-10-29', NOW)).toBe(true);
    expect(isBookableDate('2026-11-02', NOW)).toBe(true);
    expect(isBookableDate('2026-11-03', NOW)).toBe(false);
    expect(isBookableDate('2026-10-28', NOW)).toBe(false);
  });

  it('formats slots like the M1 screens', () => {
    expect(formatSlot(19)).toBe('7:00 PM – 8:00 PM');
    expect(makeBookingId('safeen', '2026-10-29', 19)).toMatch(/^TP-291026 \d{3}$/);
  });
});

describe('slot state', () => {
  it('marks started slots as passed and own bookings as yours', () => {
    const late = new Date(2026, 9, 29, 19, 30);
    expect(slotState('safeen', '2026-10-29', 19, [], late)).toBe('passed');
    const own = [{ pitchId: 'safeen', dateKey: '2026-10-30', hour: 19 }];
    expect(slotState('safeen', '2026-10-30', 19, own, NOW)).toBe('yours');
  });

  it('is stable for the same pitch, day and hour', () => {
    const a = slotState('akkad', '2026-10-31', 18, [], NOW);
    const b = slotState('akkad', '2026-10-31', 18, [], NOW);
    expect(a).toBe(b);
  });

  it('skips a day with nothing left', () => {
    const lateNight = new Date(2026, 9, 29, 23, 0);
    expect(firstDayWithSpace('safeen', [], lateNight)).not.toBe(toDateKey(lateNight));
  });
});

describe('saved state from the browser', () => {
  const goodLineup = [
    { key: 'GK', position: 'GK', playerId: 'rebin', status: 'confirmed', invitedAt: null },
    { key: 'DEF', position: 'DEF', playerId: 'hawre', status: 'invited', invitedAt: 5 },
    { key: 'MID1', position: 'MID', playerId: 'dara', status: 'confirmed', invitedAt: null },
    { key: 'MID2', position: 'MID', playerId: null, status: 'open', invitedAt: null },
    { key: 'FWD', position: 'FWD', playerId: 'me', status: 'confirmed', invitedAt: null },
  ];
  const good = { pitchId: 'safeen', dateKey: '2026-10-29', hour: 19, method: 'FastPay', createdAt: 1, lineup: goodLineup };

  it('keeps a valid booking and recomputes its id and price', () => {
    const out = sanitizePersisted({ bookings: [{ ...good, id: '<img src=x>', total: 1 }], motion: 'reduced' });
    expect(out.bookings).toHaveLength(1);
    expect(out.bookings[0]?.id).toMatch(/^TP-291026 \d{3}$/);
    expect(out.bookings[0]?.total).toBe(25000);
    expect(out.motion).toBe('reduced');
  });

  it('drops anything with an unknown pitch, player, position or method', () => {
    const bad = [
      { ...good, pitchId: 'nowhere' },
      { ...good, method: 'Card' },
      { ...good, hour: 3 },
      { ...good, lineup: goodLineup.map((s) => (s.key === 'GK' ? { ...s, playerId: 'hawre' } : s)) },
      { ...good, lineup: goodLineup.map((s) => (s.key === 'DEF' ? { ...s, playerId: 'ghost' } : s)) },
      { ...good, lineup: goodLineup.slice(0, 4) },
      'not an object',
      null,
    ];
    expect(sanitizePersisted({ bookings: bad }).bookings).toHaveLength(0);
  });

  it('ignores duplicates and junk at the top level', () => {
    expect(sanitizePersisted({ bookings: [good, good] }).bookings).toHaveLength(1);
    expect(sanitizePersisted('garbage')).toEqual({ bookings: [], motion: 'system' });
    expect(sanitizePersisted({ bookings: 'x', motion: 'fast' })).toEqual({ bookings: [], motion: 'system' });
  });

  it('turns booking ids into route-safe slugs', () => {
    expect(bookingSlug('TP-291026 074')).toBe('TP-291026-074');
  });
});

describe('away side', () => {
  it('fields the same 1-1-2-1 shape for every match', () => {
    for (let hour = 14; hour <= 21; hour += 1) {
      const away = opponentsFor(`TP-291026 ${hour}`);
      expect(away.map((s) => s.key)).toEqual(['GK', 'DEF', 'MID1', 'MID2', 'FWD']);
      expect(away.map((s) => s.opponent.position)).toEqual(['GK', 'DEF', 'MID', 'MID', 'FWD']);
      expect(new Set(away.map((s) => s.opponent.id)).size).toBe(5);
    }
  });

  it('shows the same opponents every time for one match', () => {
    expect(opponentsFor('TP-291026 074')).toEqual(opponentsFor('TP-291026 074'));
  });
});
