# Topane

Topane is a five-a-side football pitch booking app for Erbil, built for the CSE304 HCI course (University of Kurdistan Hewler). It is coursework: the point is a well-designed prototype, judged against the course's HCI principles.

**Status: V1 built on 2026-12-15** in `topane/` (Vite, React, TypeScript, Tailwind v4, Leaflet). Scope is fixed at the two M1 tasks: (1) find and book a pitch slot, (2) set up the lineup and fill empty spots so spectators can see who is playing. Four tabs: Home and Map (Task 1), Lineup (Task 2), Account (profile and Preferences only). Fully translated into English, Sorani, Kurmanji and Arabic (`topane/src/i18n/`); the non-English wording still needs a native speaker's check. Ask before adding anything outside the two tasks. Report due 16 Dec 11:59pm and it needs a hosted app link.

## Where things are

- `topane/`: the app. `topane/README.md` (run, API key, data layer, demo switches) and `topane/DESIGN.md` (rationale, criteria map, checklist).
- `ideas/design-ideas.md`: the only design note kept. The three ideas carried forward — the checkered confirm button, the "Floodlit" colour palette, and the fonts. This is the source of truth for the design; read it before touching the design.
- `lectures/`: course material (lectures, labs, the Sharp/Preece/Rogers book, coursework guides). Not in git. The rules to design against come from here.
- `HCI Coursework Report Requirements.docx`, `HCI Coursework Presentation Requirements.docx` (repo root): what the report and presentation must show.
- Figma design file: https://www.figma.com/design/AMtq2X8cuXc4hqslyD5mzo/Untitled?node-id=1-64 — use the Figma tools if they are connected; otherwise work from `ideas/design-ideas.md` and say so.

## Design ideas carried forward (from `ideas/design-ideas.md`)

Read the note for the full detail; the headlines:
- **Colour:** "Floodlit" palette, dark (default) and light. Lime is the one action colour — one main button per screen, nothing else. Red for errors only, green for success only. Never colour alone: every state also carries an icon and a word.
- **Fonts:** Noto Sans for Latin (English and Kurmanji), Noto Sans Arabic for Arabic script (Arabic and Sorani). Weights 400 and 600. Scale 28 / 20 / 16 / 14 px, nothing under 14 px. Line height 1.5, or 1.7 for Arabic script. No ALL CAPS.
- **Checkered confirm button:** on confirm, a checkered football pattern rolls in (about 1 second), then a tick plus the word "Confirmed". Decorative — skipped under `prefers-reduced-motion`.
- **Never use the middle dot (·) as a separator.** Use a comma, a line break or "and".

## How to work

- Brainstorm and plan before building anything bigger than a small fix. The scope is the two tasks above; anything else is the user's call, so ask first.
- Apply the HCI principles from `lectures/` to every design decision, and keep the coursework report/presentation requirements in mind.
- Record new design decisions in `ideas/design-ideas.md`.
- Keep the prototype simulated: no real money, no real sign-in, no real personal data.
- Commit and push only when the user asks.

## Commands

Run from `topane/`:
- `npm run dev`: dev server on http://localhost:5173 (also `.claude/launch.json` config "topane-dev")
- `npm run build`: type check, then static build to `dist/`
- `npm run contrast`: checks every colour pair in both modes against WCAG AA

Google Places key: `topane/.env` (copy `.env.example`), `GOOGLE_PLACES_API_KEY=`. No key means the 21 real Erbil pitches saved from Google Maps in `topane/src/data/places/erbil.ts` (photos in `topane/public/pitches/`).
