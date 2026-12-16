// ===================================================================
//  PLACES DATA LAYER: the one place the app gets pitch data from.
//
//  With a key in .env (GOOGLE_PLACES_API_KEY, or GOOGLE_MAPS_API_KEY)
//  it asks Google Places (New) for real names, addresses, ratings,
//  opening hours and photos. Without a key it uses ERBIL_PITCHES: real
//  Erbil pitches and photos saved from Google Maps (data/places/erbil.ts).
//  Screens never call Google directly; they only use the functions below.
// ===================================================================

import type { Pitch } from '../types'
import { ERBIL_PITCHES } from './erbil'
import { getGooglePitch, searchGooglePitches } from './google'

const KEY = (import.meta.env.GOOGLE_PLACES_API_KEY || import.meta.env.GOOGLE_MAPS_API_KEY || '').trim()

let useSample = KEY === ''
let cache: Pitch[] | null = null
let pending: Promise<Pitch[]> | null = null

export function dataSource(): 'google' | 'maps' {
  return useSample ? 'maps' : 'google'
}

/** After a Google failure, the person can choose to carry on with the saved Erbil pitches. */
export function switchToSample() {
  useSample = true
  cache = null
  pending = null
}

/** Cached pitches, if they have already loaded. Lets screens skip the skeleton. */
export function peekPitches(): Pitch[] | null {
  return cache
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function listPitches(opts: { simulateError?: boolean } = {}): Promise<Pitch[]> {
  if (opts.simulateError) {
    // Demo switch (?demo=error) so the error state can be shown in a presentation.
    return wait(900).then(() => {
      throw new Error('Simulated network error')
    })
  }
  if (cache) return Promise.resolve(cache)
  if (!pending) {
    const load = useSample
      ? wait(700).then(() => ERBIL_PITCHES) // short delay so the loading state is real
      : searchGooglePitches(KEY)
    pending = load.then(
      (list) => {
        cache = list
        pending = null
        return list
      },
      (err) => {
        pending = null
        throw err
      },
    )
  }
  return pending
}

export function peekPitch(id: string): Pitch | null {
  return cache?.find((p) => p.id === id) ?? null
}

export async function getPitch(id: string): Promise<Pitch | null> {
  const known = peekPitch(id)
  if (known) return known
  if (useSample) {
    await wait(500)
    return ERBIL_PITCHES.find((p) => p.id === id) ?? null
  }
  return getGooglePitch(KEY, id)
}
