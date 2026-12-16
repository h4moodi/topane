// SIMULATED availability. Slots booked by "other teams" come from a seeded hash,
// so each pitch shows the same pattern every visit and in every demo.

import type { Pitch } from './types'
import { rand01 } from '../lib/random'
import { todayISO } from '../lib/dates'

export type SlotStatus = 'free' | 'booked' | 'yours'
export type Slot = { hour: number; status: SlotStatus }

type Mine = { pitchId: string; date: string; hour: number } | null

export function slotsFor(pitch: Pitch, date: string, mine: Mine = null, now = new Date()): Slot[] {
  const out: Slot[] = []
  const isToday = date === todayISO()
  for (let h = pitch.openHour; h < pitch.closeHour; h++) {
    if (isToday && h <= now.getHours()) continue // already started or past
    if (mine && mine.pitchId === pitch.id && mine.date === date && mine.hour === h) {
      out.push({ hour: h, status: 'yours' })
      continue
    }
    const taken = rand01(`${pitch.id}|${date}|${h}`) < pitch.busyness
    out.push({ hour: h, status: taken ? 'booked' : 'free' })
  }
  return out
}

export function firstFree(pitch: Pitch, date: string, mine: Mine = null): number | null {
  return slotsFor(pitch, date, mine).find((s) => s.status === 'free')?.hour ?? null
}

export type SlotGroup = 'afternoon' | 'evening' | 'late'

export function groupSlots(slots: Slot[]): { id: SlotGroup; slots: Slot[] }[] {
  const groups: { id: SlotGroup; slots: Slot[] }[] = [
    { id: 'afternoon', slots: slots.filter((s) => s.hour < 17) },
    { id: 'evening', slots: slots.filter((s) => s.hour >= 17 && s.hour < 22) },
    { id: 'late', slots: slots.filter((s) => s.hour >= 22) },
  ]
  return groups.filter((g) => g.slots.length > 0)
}
