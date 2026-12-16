import type { LatLng } from '../data/types'

/** Erbil Citadel. Distances are measured from here, so no real location is ever asked for. */
export const CITY_CENTRE: LatLng = { lat: 36.1912, lng: 44.0092 }

// Prices, distances and lists are written per language in src/i18n/index.tsx.

export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export function directionsUrl(to: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`
}
