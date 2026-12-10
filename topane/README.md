# Topane

Client demo of Topane, a five-a-side pitch booking app for Erbil. It covers both task flows from the M1 brief:

1. **Find and book a pitch:** find a pitch → choose a time → review and pay → booking confirmed
2. **Build a team and show the lineup:** set up the lineup → invite players → full team confirmed → spectator view

It also has the Home, Matches, Map, Players and Account tabs. The home page is a 3D floodlit pitch: as you scroll, the camera drops to pitch level and the ball is struck into the goal.

Venues, players and prices are sample data. Payment is simulated, and bookings are saved only in the browser.

## Run it

```bash
npm install
npm run dev          # local dev server
npm test             # unit tests for dates, slots and saved-data checks
npm run build        # static site in dist/ (hash routing, CSP meta tag)
npm run build:single # one self-contained HTML file in dist-single/
```

`dist/` deploys to any static host. `vercel.json` adds the security headers when hosted on Vercel; set the same headers on any other host.

## Stack

| Job | Library |
|---|---|
| UI | React 19, TypeScript, Tailwind CSS 4 |
| Routing | React Router (hash routes; memory routes in the single-file build) |
| 3D scene | Three.js through React Three Fiber 9 |
| Scroll-driven camera, headline intro | GSAP ScrollTrigger, SplitText |
| Page, tab and list transitions | Motion (`motion/react`) |
| Smooth wheel scrolling (desktop) | Lenis |
| State | Zustand, persisted to localStorage |

## Security

The app has no backend, accounts or real payments. Within that scope:

- **No network calls.** Nothing is fetched and nothing is sent anywhere. The only outbound link is "Get directions", which opens Google Maps with `noopener noreferrer`.
- **Strict content security policy.** Scripts are allowed from the site's own origin only, with no inline scripts and no `eval`. `form-action`, `object-src` and framing are locked down.
- **Every input is validated.** Route parameters (pitch id, date, hour, booking id) are checked against known values before anything renders. Search text is length-capped and only ever rendered as text, never as HTML.
- **Saved data is treated as untrusted.** Data read back from localStorage is checked field by field. Unknown pitches, players or payment methods are dropped, and the booking id and price are recomputed.
- **No double charges.** The pay button locks on first press, and the slot is checked again before the booking is created.
- **No known vulnerabilities.** `npm audit` reports 0 at the time of writing.

## Accessibility and performance

- The 3D scene stops rendering once it is scrolled out of view or the tab is hidden, caps pixel ratio at 1.75, and falls back to a drawn poster when WebGL is unavailable.
- With reduced motion turned on (device setting or Account → Reduce motion), the camera holds still and smooth scrolling is off.
- The camera's idle drift has a pause control.
- Controls have labels and visible focus, focus moves to each new screen, and status updates are announced to screen readers.

## Known

React Three Fiber 9.8.2, the latest stable release, logs a `THREE.Clock` deprecation warning from inside the library. The app's own code does not use `Clock`.
