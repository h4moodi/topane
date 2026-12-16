// ===================================================================
//  GOOGLE PLACES (New) adapter. Used only when a key is set in .env.
//  Turns Google results into the app's Pitch shape. Google has no
//  pitch prices or bookable slots, so those stay simulated.
// ===================================================================

import type { Pitch, Photo } from '../types'
import { CITY_CENTRE } from '../../lib/format'
import { hash } from '../../lib/random'

const BASE = 'https://places.googleapis.com/v1'

const FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'shortFormattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'regularOpeningHours',
  'photos',
]

type GPhoto = {
  name: string
  authorAttributions?: { displayName?: string; uri?: string }[]
}

type GPlace = {
  id: string
  displayName?: { text?: string }
  formattedAddress?: string
  shortFormattedAddress?: string
  location?: { latitude: number; longitude: number }
  rating?: number
  userRatingCount?: number
  regularOpeningHours?: {
    weekdayDescriptions?: string[]
    periods?: { open?: { day: number; hour: number }; close?: { day: number; hour: number } }[]
  }
  photos?: GPhoto[]
}

export class PlacesError extends Error {}

async function call<T>(url: string, key: string, init: RequestInit, mask: string): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': mask,
      ...(init.headers ?? {}),
    },
  })
  if (!res.ok) {
    let detail = ''
    try {
      const body = await res.json()
      detail = body?.error?.message ?? ''
    } catch {
      /* body was not JSON */
    }
    throw new PlacesError(`Google Places answered ${res.status}. ${detail}`.trim())
  }
  return res.json() as Promise<T>
}

function photoUrl(key: string, p: GPhoto): string {
  return `${BASE}/${p.name}/media?maxWidthPx=1200&key=${encodeURIComponent(key)}`
}

function bookableHours(place: GPlace): { open: number; close: number } {
  const first = place.regularOpeningHours?.periods?.[0]
  if (!first?.open || !first.close) return { open: 16, close: 25 }
  const open = Math.max(8, first.open.hour)
  let close = first.close.hour
  if (first.close.day !== first.open.day || close <= open) close += 24
  return { open, close: Math.min(close, 26) }
}

function toPitch(key: string, p: GPlace): Pitch | null {
  if (!p.location) return null
  const name = p.displayName?.text ?? 'Football pitch'
  const seed = hash(p.id)
  const { open, close } = bookableHours(p)
  const photos: Photo[] = (p.photos ?? []).slice(0, 6).map((ph, i) => {
    const author = ph.authorAttributions?.[0]
    return {
      src: photoUrl(key, ph),
      alt: `Photo ${i + 1} of ${name}`,
      credit: author?.displayName ? { name: author.displayName, url: author.uri } : undefined,
    }
  })
  return {
    id: p.id,
    name,
    area: (p.shortFormattedAddress ?? p.formattedAddress ?? 'Erbil').split(',')[0],
    address: p.formattedAddress ?? '',
    location: { lat: p.location.latitude, lng: p.location.longitude },
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? 0,
    hours: p.regularOpeningHours?.weekdayDescriptions ?? [],
    openHour: open,
    closeHour: close,
    // Simulated: Google does not know pitch prices.
    pricePerHour: 20000 + (seed % 5) * 5000,
    surface: 'Artificial turf',
    amenities: ['lights', 'bibs'],
    photos,
    busyness: 0.25 + ((seed >> 4) % 30) / 100,
    source: 'google',
  }
}

export async function searchGooglePitches(key: string): Promise<Pitch[]> {
  const data = await call<{ places?: GPlace[] }>(
    `${BASE}/places:searchText`,
    key,
    {
      method: 'POST',
      body: JSON.stringify({
        textQuery: 'five a side football pitch in Erbil',
        pageSize: 12,
        locationBias: {
          circle: {
            center: { latitude: CITY_CENTRE.lat, longitude: CITY_CENTRE.lng },
            radius: 15000,
          },
        },
      }),
    },
    FIELDS.map((f) => `places.${f}`).join(','),
  )
  return (data.places ?? []).map((p) => toPitch(key, p)).filter((p): p is Pitch => p !== null)
}

export async function getGooglePitch(key: string, id: string): Promise<Pitch | null> {
  const place = await call<GPlace>(
    `${BASE}/places/${encodeURIComponent(id)}`,
    key,
    { method: 'GET' },
    FIELDS.join(','),
  )
  return toPitch(key, place)
}
