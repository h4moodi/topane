# Topane V1

Book a five-a-side pitch in Erbil, then fill your lineup. A CSE304 HCI prototype: payments, players and replies are simulated.

## Run it

```
cd topane
npm install
npm run dev
```

Open http://localhost:5173. `npm run build` makes the static site in `dist/`.

## Where the Google key goes

1. Copy `.env.example` to `.env` in this `topane/` folder.
2. Paste the key after `GOOGLE_PLACES_API_KEY=`. (`GOOGLE_MAPS_API_KEY` also works if the first one is empty.)
3. Restart `npm run dev`.

With no key, the app uses 9 real Erbil pitches saved from Google Maps (`src/data/places/erbil.ts`, photos in `public/pitches/`) and says on screen that prices and free times are simulated.

The key needs **Places API (New)** turned on in Google Cloud. A browser app cannot hide its key, so in Google Cloud, under Credentials, limit the key to:
- your site's address (HTTP referrers, for example `http://localhost:5173/*` and your hosted URL);
- the Places API (New) only.

The map itself needs no key. It uses OpenStreetMap tiles through Leaflet.

## How the data layer works

All pitch data goes through `src/data/places/index.ts`. Screens never call Google directly.

| File | What it does |
|---|---|
| `src/data/places/index.ts` | Picks Google or the saved Erbil data, caches it, and adds a short delay to saved data so the loading state is real |
| `src/data/places/google.ts` | Calls Places API (New) text search and place details, then maps the results to `Pitch` |
| `src/data/places/erbil.ts` | 9 real Erbil pitches from Google Maps (16 Dec 2026), kept for a clear photo: real names, positions, ratings and photos; invented prices (20,000 to 35,000 IQD), hours, surface and amenities |
| `public/pitches/` | The pitch photos, resized to 960 px. Credited "Photo from Google Maps" with a link to each place. Third-party photos, used for this coursework only |
| `src/data/slots.ts` | Simulated free and booked hours, seeded so every demo looks the same |
| `src/data/players.ts` | Fictional players and the five lineup spots |

Google has no pitch prices or bookable hours, so those stay simulated even with a key, and the screen says so.

## The 3D stadium on Home

`src/three/Stadium.tsx` lays out Home the 10 Dec way. The stadium scene (`src/three/PitchScene.tsx` and its helpers, three.js and React Three Fiber) is fixed behind the page, scrolling moves its camera down to the pitch, and the pitch list rises over it as a sheet. The scene loads as a separate file, stops drawing when covered or hidden, has a Pause camera button on desktop, and respects reduced motion. Without WebGL, a CSS pitch drawing stands in.

## Demo switches

- `/?demo=error` shows the "couldn't load the pitches" error state once. Try again then recovers.
- Inviting a player: they accept after about 3.5 seconds (`REPLY_MS` in `src/state/store.tsx`).
- Booking a new pitch replaces the current match and resets the lineup. That is the way to start the demo again.
- The booking and lineup survive a refresh (localStorage).

## Hosting

The app is a static site. On Vercel: import the repo, set the root directory to `topane`, and add `GOOGLE_PLACES_API_KEY` as an environment variable if you have one. `vercel.json` sends every path to `index.html` so links like `/watch/TP-...` work.

## Screens

| Task | Route | Screen |
|---|---|---|
| 1 | `/` | Home tab: day strip, search and the list of pitches |
| 1 | `/map` | Map tab: day strip, map of pitches, preview card |
| 1 | `/pitch/:id` | Pitch details, photo gallery, pick a time |
| 1 | `/pitch/:id/review` | Review and pay (team name optional), with the checkered confirm button |
| 1 | `/booked` | Booking confirmed, which leads into Task 2 |
| 2 | `/lineup` | Lineup tab: your booking, then the lineup on a pitch |
| 2 | `/lineup/fill/:spot` | Find a player for one open spot |
| 2 | `/watch/:bookingId` | Spectator page, read only |
| | `/account` | Account tab: simulated profile, Preferences (language, dark or light) |

Old links `/match` and `/match/fill/:spot` redirect to the lineup.

## Languages

English, Sorani (`ckb`, right to left), Kurmanji (`ku`) and Arabic (`ar`, right to left). The dictionaries are in `src/i18n/`; `en.ts` is the source and the others must have every key, or the build fails. The non-English text is a draft for a native speaker to check.

See `DESIGN.md` for the design rationale and the final checklist.
