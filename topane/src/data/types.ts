export type LatLng = { lat: number; lng: number }

export type Photo = {
  src: string
  alt: string
  /** Google requires the photographer's name to be shown with each photo. */
  credit?: { name: string; url?: string }
}

export type Amenity = 'lights' | 'bibs' | 'parking' | 'changing' | 'indoor' | 'water'

export type Pitch = {
  id: string
  name: string
  area: string
  address: string
  location: LatLng
  rating: number | null
  reviewCount: number
  /** One line per weekday, Monday first, e.g. "Monday: 16:00 to 01:00". */
  hours: string[]
  /** Bookable hours. closeHour can pass midnight: 25 means 01:00. */
  openHour: number
  closeHour: number
  pricePerHour: number
  surface: string
  amenities: Amenity[]
  photos: Photo[]
  /** Share of slots already taken by other teams (simulated), 0 to 1. */
  busyness: number
  source: 'google' | 'maps'
}
