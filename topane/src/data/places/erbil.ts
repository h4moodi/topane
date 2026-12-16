// ===================================================================
//  REAL ERBIL PITCHES (used when no Google Places key is set)
//
//  Collected on 16 Dec 2026 from Google Maps (via Firecrawl): names,
//  coordinates, ratings, review counts and photos are real. Photos are
//  in public/pitches/, credited to Google Maps on screen, and kept only
//  where they show the pitch (no close-up people).
//
//  Invented for the prototype: the price (a random 20,000 to 35,000 IQD
//  an hour), opening hours, surface, amenities and how busy each pitch is.
// ===================================================================

import type { Amenity, Pitch } from '../types'

type Seed = {
  id: string
  name: string
  area: string
  address: string
  lat: number
  lng: number
  rating: number
  reviewCount: number
  placeId: string
  photos: string[]
  surface: string
  amenities: Amenity[]
  price: number
  open: number
  close: number
  busyness: number
}

const SEEDS: Seed[] = [
  { id: "handasa", name: "Handasa Football Field", area: "Handasa", address: "Handasa, south Erbil",
    lat: 36.1398689, lng: 44.0213957, rating: 3.9, reviewCount: 16, placeId: "ChIJhUkj_fs7B0ARZvWck0BMmwg",
    photos: ["handasa-1.jpg", "handasa-2.jpg", "handasa-3.jpg"], surface: "Artificial turf", amenities: ["lights", "parking"],
    price: 23000, open: 16, close: 26, busyness: 0.58 },
  { id: "farmanbaran", name: "Farmanbaran Football Field", area: "Farmanbaran", address: "Farmanbaran, east Erbil",
    lat: 36.1480444, lng: 44.0608044, rating: 3.7, reviewCount: 65, placeId: "ChIJpW1XohklB0ARgXGBHuVyuBw",
    photos: ["farmanbaran-1.jpg", "farmanbaran-2.jpg"], surface: "Artificial turf", amenities: ["lights", "water"],
    price: 23000, open: 15, close: 26, busyness: 0.45 },
  { id: "leo-academy", name: "Leo Sport Academy Pitch", area: "Ankawa", address: "Ankawa, Erbil",
    lat: 36.239081, lng: 43.9833935, rating: 4.3, reviewCount: 20, placeId: "ChIJW79Gwh4fB0ARlc31C2W0cx8",
    photos: ["leo-academy-1.jpg"], surface: "Indoor court", amenities: ["indoor", "changing", "bibs"],
    price: 33000, open: 17, close: 26, busyness: 0.54 },
  { id: "badawa-stadium", name: "Badawa Stadium", area: "Badawa", address: "100 Meter Road, Badawa, Erbil",
    lat: 36.165554, lng: 44.040397, rating: 4.2, reviewCount: 27, placeId: "ChIJuUO3LE0lB0ARkYupFaLs3jE",
    photos: ["badawa-stadium-1.jpg", "badawa-stadium-2.jpg"], surface: "Artificial turf", amenities: ["lights", "parking", "water"],
    price: 35000, open: 17, close: 25, busyness: 0.3 },
  { id: "hanasty", name: "Hanasty Pitch", area: "Hanasty", address: "Hanasty, east Erbil",
    lat: 36.1877251, lng: 44.0638799, rating: 4.3, reviewCount: 8, placeId: "ChIJy4BdAesjB0ARS_DAYzNbiD8",
    photos: ["hanasty-1.jpg", "hanasty-2.jpg"], surface: "Artificial turf", amenities: ["lights"],
    price: 22000, open: 14, close: 25, busyness: 0.53 },
  { id: "akkad-ankawa", name: "Akkad Ankawa Football Ground", area: "Ankawa", address: "Akad Street, Ankawa, Erbil",
    lat: 36.2329625, lng: 44.0011448, rating: 4.2, reviewCount: 12, placeId: "ChIJX29JLakfB0ARnICE6eIQ_0Y",
    photos: ["akkad-ankawa-1.jpg"], surface: "Artificial turf", amenities: ["lights", "changing", "parking"],
    price: 34000, open: 14, close: 25, busyness: 0.47 },
  { id: "east-stadium", name: "East Erbil Football Stadium", area: "Erbil", address: "Plus code 53X4+949, Erbil",
    lat: 36.1982717, lng: 44.0539892, rating: 4.2, reviewCount: 14, placeId: "ChIJbQ0u-s8jB0ARm3UrmOLnmVA",
    photos: ["east-stadium-1.jpg", "east-stadium-2.jpg"], surface: "Artificial turf", amenities: ["parking"],
    price: 26000, open: 16, close: 25, busyness: 0.34 },
  { id: "dolarawa", name: "Dolarawa Pitch", area: "Dolarawa", address: "Dolarawa, Erbil",
    lat: 36.2056701, lng: 44.0311355, rating: 4.8, reviewCount: 6, placeId: "ChIJaxhWIAAjB0ARAARRinnED2M",
    photos: ["dolarawa-1.jpg"], surface: "Premium turf", amenities: ["lights", "bibs", "water"],
    price: 31000, open: 16, close: 26, busyness: 0.46 },
  { id: "paytaxt", name: "Paytaxt Pitch", area: "Erbil", address: "Plus code 62F3+C68, Erbil",
    lat: 36.2235625, lng: 44.0030625, rating: 4.0, reviewCount: 22, placeId: "ChIJ4aUbZ78ZB0AR80PETHfmRGQ",
    photos: ["paytaxt-1.jpg"], surface: "Premium turf", amenities: ["lights", "bibs", "parking"],
    price: 30000, open: 14, close: 26, busyness: 0.42 },
  { id: "qallay-nwe", name: "Qallay Nwe Stadium", area: "Qallay Nwe", address: "Qallay Nwe, east of Erbil",
    lat: 36.1667678, lng: 44.1371263, rating: 4.9, reviewCount: 12, placeId: "ChIJ5enVG5wnB0ARK1O5eOzdj3c",
    photos: ["qallay-nwe-1.jpg", "qallay-nwe-2.jpg"], surface: "Artificial turf", amenities: ["lights", "water"],
    price: 29000, open: 16, close: 24, busyness: 0.55 },
  { id: "football-yard", name: "Football Yard", area: "Erbil", address: "Plus code 5XPH+5F7, Erbil",
    lat: 36.1854117, lng: 43.9786803, rating: 4.4, reviewCount: 8, placeId: "ChIJV-hEv-kiB0ARGail5d3pU6U",
    photos: ["football-yard-1.jpg", "football-yard-2.jpg"], surface: "Natural grass", amenities: ["parking"],
    price: 29000, open: 14, close: 25, busyness: 0.35 },
  { id: "aso", name: "Aso Pitch", area: "Erbil", address: "Plus code 525X+FR4, Erbil",
    lat: 36.1586427, lng: 44.0495713, rating: 4.7, reviewCount: 19, placeId: "ChIJYdlJXtQlB0ARuzYScOVqobY",
    photos: ["aso-1.jpg"], surface: "Natural grass", amenities: ["parking", "water"],
    price: 33000, open: 14, close: 25, busyness: 0.56 },
  { id: "tablo-sky-play", name: "Tablo Sky Play", area: "Kirkuk Road", address: "Kirkuk Road, Erbil",
    lat: 36.1713269, lng: 44.0127003, rating: 5.0, reviewCount: 3, placeId: "ChIJ0_dpQ_wjB0ART44MQNC4H7k",
    photos: ["tablo-sky-play-1.jpg", "tablo-sky-play-2.jpg", "tablo-sky-play-3.jpg"], surface: "Premium turf", amenities: ["lights", "bibs", "changing", "parking", "water"],
    price: 35000, open: 14, close: 25, busyness: 0.4 },
  { id: "badawa-pitch", name: "Badawa Football Pitch", area: "Badawa", address: "Badawa, Erbil",
    lat: 36.1696032, lng: 44.0482433, rating: 5.0, reviewCount: 7, placeId: "ChIJ689iaLclB0ARozu7Eaoh174",
    photos: ["badawa-pitch-1.jpg"], surface: "Artificial turf", amenities: ["lights"],
    price: 35000, open: 16, close: 26, busyness: 0.3 },
  { id: "ashti", name: "Ashti Stadium", area: "Ashti", address: "Ashti, east of Erbil",
    lat: 36.2161189, lng: 44.1219, rating: 4.7, reviewCount: 6, placeId: "ChIJWZtgoNogB0ARFcf7XiSm6sA",
    photos: ["ashti-1.jpg"], surface: "Artificial turf", amenities: ["lights", "parking"],
    price: 33000, open: 17, close: 25, busyness: 0.41 },
  { id: "khukurk", name: "Khukurk Football Field", area: "Erbil", address: "Plus code 52XF+RXR, Erbil",
    lat: 36.1996017, lng: 44.0248943, rating: 4.5, reviewCount: 19, placeId: "ChIJZWRmxeUjB0ARIUkMsT7HFsQ",
    photos: ["khukurk-1.jpg", "khukurk-2.jpg"], surface: "Artificial turf", amenities: ["bibs", "water"],
    price: 20000, open: 17, close: 24, busyness: 0.51 },
  { id: "dream-city", name: "Dream City Football Pitch", area: "Dream City", address: "Dream City, Erbil",
    lat: 36.204675, lng: 43.9727616, rating: 4.8, reviewCount: 4, placeId: "ChIJb0LxUQAjB0AR2TqHGXIKiOg",
    photos: ["dream-city-1.jpg"], surface: "Premium turf", amenities: ["lights", "bibs", "changing", "parking"],
    price: 21000, open: 17, close: 24, busyness: 0.49 },
  { id: "dostan", name: "Dostan Pitch", area: "Erbil", address: "Plus code 6286+CQ6, Erbil",
    lat: 36.2160495, lng: 44.0119017, rating: 4.4, reviewCount: 11, placeId: "ChIJTQ7bCY4jB0ARVpt4ed1ntOs",
    photos: ["dostan-1.jpg", "dostan-2.jpg"], surface: "Artificial turf", amenities: ["lights", "changing"],
    price: 33000, open: 16, close: 24, busyness: 0.39 },
  { id: "16-ab", name: "16 Ab Pitch", area: "Erbil", address: "Erbil",
    lat: 36.1668125, lng: 43.9888125, rating: 3.8, reviewCount: 108, placeId: "ChIJVf2RdzEjB0ARCADyR2EZRf0",
    photos: ["16-ab-1.jpg", "16-ab-2.jpg"], surface: "Artificial turf", amenities: ["lights", "parking", "water"],
    price: 27000, open: 14, close: 25, busyness: 0.47 },
  { id: "hasarok", name: "Hasarok Football Pitch", area: "Hasarok", address: "Hasarok, Erbil",
    lat: 36.1685157, lng: 44.0761243, rating: 4.1, reviewCount: 9, placeId: "ChIJawwqbxklB0ARsObK1xU3oFw",
    photos: ["hasarok-1.jpg"], surface: "Artificial turf", amenities: ["lights"],
    price: 28000, open: 17, close: 25, busyness: 0.47 },
  { id: "shamayl", name: "Shamayl Football Pitch", area: "Ankawa", address: "Plus code 6XQV+3JW, Erbil",
    lat: 36.2372641, lng: 43.9940345, rating: 4.0, reviewCount: 23, placeId: "ChIJZwcFmXYfB0ARiQWAWjd4E-M",
    photos: ["shamayl-1.jpg"], surface: "Artificial turf", amenities: ["lights", "bibs"],
    price: 29000, open: 17, close: 26, busyness: 0.48 },
]

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const h = (n: number) => `${String(n % 24).padStart(2, '0')}:00`
const mapsUrl = (placeId: string) => `https://www.google.com/maps/place/?q=place_id:${placeId}`

export const ERBIL_PITCHES: Pitch[] = SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  area: s.area,
  address: s.address,
  location: { lat: s.lat, lng: s.lng },
  rating: s.rating,
  reviewCount: s.reviewCount,
  hours: WEEK.map((d) => `${d}: ${h(s.open)} to ${h(s.close)}`),
  openHour: s.open,
  closeHour: s.close,
  pricePerHour: s.price,
  surface: s.surface,
  amenities: s.amenities,
  photos: s.photos.map((file, i) => ({
    src: `/pitches/${file}`,
    alt: `Photo ${i + 1} of ${s.name}`,
    credit: { name: 'Google Maps', url: mapsUrl(s.placeId) },
  })),
  busyness: s.busyness,
  source: 'maps',
}))
