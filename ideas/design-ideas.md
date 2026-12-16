# Topane design ideas

The one note kept after the 2026-12-15 reset. The old notes, the app code and the
archived designs were all scrapped to rebuild from scratch on top of the lectures and
the Figma file. These are the three ideas worth carrying forward.

## 1. Football checkered pattern (the confirm button)

My original idea: the confirm-booking button rolls in a checkered (football) pattern and
puts a check in the middle of it.

How it should behave:
- On confirm, the checkered motif rolls into the main button (about 1 second), then a tick
  appears in the middle with the word "Confirmed".
- The tick uses the button's **label** colour (dark `#0B1220` on the dark lime button, white
  on the light green button), never green — a green tick on lime fails contrast.
- It is decorative: under `prefers-reduced-motion`, skip the roll and just show the tick + word.
- It is a shape **and** a word, so it never relies on colour alone (colour-blind safe).

## 2. Colour palette — "Floodlit", lime as the one action colour

Two modes. Lime is the only action colour: one main button per screen, nothing else.
Red = error only, green = success only. Every state carries an icon **and** a word, never
colour alone.

### Floodlit Night (dark, default)
| Role | Hex |
|---|---|
| Base (background) | `#0B1220` |
| Panel (cards, sheets) | `#131D31` |
| Text | `#F1EFE6` |
| Secondary text | `#9AA6B8` |
| Border | `#6B7896` |
| Action (lime) | `#B5F23D`, label `#0B1220` |
| Success | `#4ADE80` |
| Waiting | `#FBBF24` |
| Error | `#FF7A7A` |
| Home kit (illustration) | `#2F6BDF` |

### Floodlit Day (light)
| Role | Hex |
|---|---|
| Base (paper) | `#F4F1EA` |
| Panel | `#FFFFFF` |
| Text (ink) | `#0B1220` |
| Secondary text | `#4B5870` |
| Border | `#6B7896` |
| Action (deep lime) | `#4D7C0F`, label `#FFFFFF` |
| Success | `#166534` (was `#15803D`, changed 2026-12-15: 4.45:1 on paper, just under AA) |
| Waiting | `#92400E` |
| Error | `#B42318` |
| Home kit (illustration) | `#2F6BDF` |

Text on the action button is always `#0B1220` in dark mode and `#FFFFFF` in light mode —
never switch these.

## 3. Fonts and typefaces

- **Latin (English + Kurdish Kurmanji):** Noto Sans.
- **Arabic script (Arabic + Kurdish Sorani):** Noto Sans Arabic — built to match Noto Sans so
  the two read as one family. These two are right-to-left.
- **Weights:** Regular 400 for body; SemiBold 600 for headings, buttons and the active tab.
  Only these two.
- **Type scale (px):** Page title 28 / Section heading 20 / Body + button labels 16 /
  labels, tabs, chips, captions 14. Nothing under 14 px.
- **Line height:** 1.5, or 1.7 for Arabic-script text.
- **No ALL CAPS** — emphasis comes from size and weight.
- **Never use the middle dot (·) as a separator** — use a comma, a line break, or "and".

## 4. Decisions made building V1 (2026-12-15)

- **Scope:** only the two M1 tasks. Task 1, find and book a pitch slot. Task 2, set up the lineup and fill empty spots so spectators can see who is playing. Seven screens, listed in `topane/README.md`.
- **Navigation (changed 2026-12-15):** four tabs, Home, Map, Lineup and Account. Home and Map are two ways into Task 1 (list or map). Lineup is Task 2 and shows the booking card above the lineup. Account holds only the simulated profile and Preferences. Icons are Phosphor: filled for the active tab, regular for the rest, plus a bold label and `aria-current`, so the state never relies on colour.
- **Stack:** Vite, React, TypeScript, Tailwind v4, hosted as a static site. three.js with React Three Fiber for the Home stadium only.
- **Map:** Leaflet with OpenStreetMap tiles (no key), darkened in Night mode. Google Places (New) supplies names, ratings, hours and photos when a key is in `.env`; otherwise the saved Erbil pitches (see Real Erbil pitches below).
- **Languages (changed 2026-12-15):** English, Sorani (right to left), Kurmanji and Arabic (right to left), every screen translated. A language mark (globe plus EN, کو, KU or ع) sits in the header on every screen; Preferences in Account repeats it next to Dark and Light. The choice is remembered. The non-English wording is a draft: a native speaker should check it.
- **Right-to-left details:** the layout mirrors, back arrows flip, and the checkered confirm roll runs right to left. Things with a real-world direction stay as they are: the photo strip, the pitch positions (left back is on the left) and the map. Digits stay Western (0 to 9) in every language, so times and prices read the same everywhere. Names and places keep their own direction inside translated sentences.
- **Team name is optional (2026-12-15):** booking works without one; the lineup then says "My team" and spectators see "Five-a-side team". Only a name over 30 characters is an error.
- **Decorative colours:** divider, skeleton, turf and chalk are mixes of palette colours, used only for decoration, never for text or state.
- **Headings:** the 28 px title uses line height 1.25 and the 20 px heading 1.4; body and labels stay at 1.5.
- **Text style:** sentence case, no ALL CAPS, no "•" or middle dot. This replaces the M1 Figma's "YOUR STARTING FIVE" and "BOOKING ID" styling.
- **Spectator page:** shows "Captain" for the organiser; only the organiser sees "You".

## 5. Real pitches and the delivery-app layout (2026-12-16)

- **Real Erbil pitches:** 21 five-a-side pitches found on Google Maps (16 Dec 2026), with their real names, map positions, ratings, review counts and 1 to 3 photos each. Big stadiums, academies, gyms and closed places were left out. Photos were kept only if they show the pitch: no close-up faces, team photos or logos. (Cut to 9 pitches later the same day: see section 11.)
- **Invented on purpose:** price per hour (random, 20,000 to 35,000 IQD), opening hours, surface, amenities and how busy each pitch is. The footer on Home says prices and free times are simulated.
- **Photo credit:** every photo is credited "Photo from Google Maps" with a link to the place. The photos belong to Google Maps contributors, so they are used for this coursework only.
- **Layout like Talabat or Lezzoo:** Home is a store-list home screen. A round search bar, the day strip, a sideways row of "Top rated in Erbil" (hidden while searching), then "All pitches" as big photo cards with sort chips (Nearest, Lowest price, Top rated). One column on phones, two on tablets, three on desktop. Each card shows the photo, a "Next free" or "Fully booked" label on it (icon and words), the name and rating, area and distance, and the price per hour.
- **Chips stay neutral:** the chosen sort chip and day are inverted (light on dark) with a tick, not lime, so lime stays the one action colour.
- **Pitch page:** the photo runs edge to edge on phones, like the top of a store page. Rating, surface and price sit in round pills under the name. Address, hours and the time picker are soft panels instead of outlined boxes.
- **Softer surfaces:** cards and panels use a panel fill with a thin divider ring instead of 2 px outlines; outlines stay for inputs and for booked (dashed) times.

## 6. The 3D stadium on Home (2026-12-16, brought back from the 10 Dec design)

- **What it is:** the Home layout from the 10 Dec design, which was saved in `old-designs/` on GitHub. A floodlit stadium fills the screen behind the first view, with stands along both touchlines. The title, a one-line pitch, the search field and a lime Search button sit over it. As you scroll, the camera drops from an aerial view to pitch level. Meanwhile the home side, in blue, passes from the keeper to the defender, across both midfielders and on to the forward, who scores. "Book it. Fill it. Play." appears where the ball lands. Then the pitch list rises over the scene as a sheet whose top already peeks above the tab bar on the first screen.
- **Why this one:** the user preferred it to the broadcast-camera header built earlier the same day. That header is replaced, with a backup outside the repo.
- **Kept from today's app:** the real Erbil pitches, the four languages, the Floodlit palette and Noto Sans. The 10 Dec look's orange, Archivo capitals and extra screens were not brought back: orange broke "lime is the one action colour", and the capitals broke "no ALL CAPS". The orange trim on the stands is now home kit blue.
- **The first screen stays dark** in both themes, because it is a night scene. The sheet below follows the chosen theme.
- **Accessibility:** the scene has `role="img"` and a description of what happens in it. Desktop has a camera drift and a Pause camera button (WCAG 2.2.2). Phones have no drift, so the scene moves only while you scroll. Under reduced motion there is no drift and the camera does not ease. The scene stops drawing once the sheet covers it or the tab is hidden. Without WebGL, a flat pitch drawing in CSS stands in.
- **Speed:** three.js and React Three Fiber load as their own file (about 263 KB compressed) after Home has drawn. Phones get a lighter tier: no bloom, one shadow, fewer grass tufts and smaller textures.
- **Built with:** three.js and React Three Fiber, in `topane/src/three/`. `Stadium.tsx` is the page layer, and `PitchScene.tsx` and its helpers are the 10 Dec code.

## 7. Design review and fixes (2026-12-16)

A heuristic review of every screen of both tasks at phone size, done with Claude Code against Nielsen's heuristics and the course lectures. This was an expert review, not the peer review or a usability test. Severity uses the 0 to 4 scale from Lecture 10. Before-and-after screenshots for each fix are in `evidence/fixes-2026-12-16/`.

| # | Screen | Problem | Heuristic or principle | Severity | What changed |
|---|---|---|---|---|---|
| 1 | Map | Price pins in the city centre lay on top of each other, so most pitches there could not be read or tapped. | Aesthetic and minimalist design (8); tap targets and Fitts' law (Lecture 9) | 3 | Pins that would overlap merge into one stacked pin with a count ("8 pitches"). Tapping it zooms in until the prices separate. The chosen pitch always keeps its own pin. |
| 2 | Find a player | The "Invite sent" message appeared at the top and covered the page title. | Visibility of system status (1) | 2 | Messages now appear at the bottom, above the action bar and tab bar, where the user's thumb and eye already are. |
| 3 | Find a player | Each player's details were one run-on sentence ("Forward, 4.7 rating, 44 games, 2.7 km away"), slow to compare. | Recognition rather than recall (6); Gestalt proximity | 2 | Short items with icons: star and rating, pin and distance, games. "Played with you" is a tag next to the name. The position is hidden while the list is already filtered to it. |
| 4 | Find a player | After a player joined, the only way on was "Back to lineup", even with another spot still open. | Flexibility and efficiency of use (7) | 2 | When another spot is open, the main button becomes "Find a player for the defender spot", with "Back to lineup" under it. |
| 5 | Lineup, Spectator | The pitch was a flat grey-green box, unlike the floodlit 3D pitch on Home. | Consistency and standards (4) | 1 | Faint mown stripes, so it reads as grass. The turf colour is unchanged, since greener turf would drop grey text below 4.5:1. |
| 6 | Booking confirmed | The "Where" row was laid out differently from the rows above it. | Consistency (4); Gestalt similarity | 1 | Same layout as the other rows: label at the start, address at the end, "Get directions" under it. |

## 8. Shown inside a phone on computers (2026-12-16)

- **What it is:** on a computer screen (at least 900 px wide and 640 px tall, with a mouse or trackpad), the app sits in a phone frame in the middle of the page, like the ChildPay prototype the user pointed to. A status bar (9:41, signal, wifi and battery) tops the screen. Phones and touch tablets get the app directly, full screen, with no frame.
- **Why:** Topane is a phone app. Markers and testers on a laptop now see it the way a player in Erbil would: phone width, tab bar at the bottom, one column of pitches.
- **How it works:** the phone holds the app in an iframe 390 px wide, so the phone layout, scrolling, the map and the 3D stadium all work unchanged inside it. The phone is as tall as the window allows, up to 844 px, so nothing is scaled down and text stays at 14 px or larger. The address bar and tab title follow the screen inside the phone, so a refresh or a copied link opens the same screen. The page background and the status bar follow the chosen theme. The status bar stays left to right in Sorani and Arabic, because it is the phone's, not the app's. The desktop scrollbar is hidden inside the phone, as on a real phone. Built in `topane/src/components/PhoneFrame.tsx`.
- **Trade-off:** the wide layout (tabs along the top, list and map side by side, three columns of pitches) no longer shows on computers. It still shows on tablets and in narrow browser windows.

## 9. The topane logo (2026-12-16)

- **The mark:** "topane" in lowercase Noto Sans SemiBold, with the ball standing in for the "o". The ball is a lime circle with two navy quarters, the same checker that rolls across the confirm button. The direction was picked from a Gemini sketch (all lime on navy). It was then redrawn by hand from the real font, so it is exact and sharp at any size, and the letters match the app.
- **In the app:** the header shows the wordmark at 28 px with off-white letters and a lime ball. The letters are not lime, so the main button stays the only lime thing you can press; the small ball is the brand, as the old mark was. In Day mode the ball turns deep lime (`#4D7C0F`) on paper. The logo always reads left to right, even in Sorani and Arabic, like any brand name; screen readers hear "Topane". Built in `topane/src/components/Logo.tsx`. The browser tab icon is the ball on a navy rounded square.
- **Files for the report and slides:** `brand/` holds SVG and PNG versions: all lime on navy (the Gemini direction), the app's dark header version, the light version, lime on a transparent background, and the app icon. `brand/make_logo.py` rebuilds them from the font.
- **The stadium ball:** the ball in the Home 3D stadium is now the logo's ball, eight checkered lime and navy sections, so the brand shows on Home and a roll flashes the checker.
- **Home headline:** a soft dark fade now sits behind "Find a pitch in Erbil" and its subtitle, so the halfway line and centre circle never run through the words (legibility, Nielsen 8, aesthetic and minimalist design).

## 10. Polish pass: surface levels (2026-12-16)

The user felt the design was flat without knowing why. A design critique of every screen at phone size found the main cause: almost everything (cards, pills, chips, time slots, secondary buttons, the language button) was the same navy rounded box with the same thin grey outline. When every element has the same weight, nothing stands out, and screens read like a form.

- **Three surface levels instead of one.**
  1. *Information* sits flat on the page with no box: the rating and surface on the pitch page (the price is now on its own line, larger), and the amenities as icon and word.
  2. *Groups* sit on a filled panel with no outline: the booking card, address, opening hours, review, confirmation and spectator details, the profile. In Day mode white panels on paper get a soft shadow instead of a line.
  3. *Things you press* sit on a new raised fill (`--raised`: `#1E2A44` at night, `#EAE6DC` by day): day and sort chips, free time slots, player filters, payment and Preferences choices, secondary buttons. Outlines stay only for fields you type into, and the dashed outline stays for booked times.
- **Chosen options are inverted with a tick everywhere.** The payment and Preferences choices now work like the day and sort chips: light on dark, with a tick. Before, they showed a thicker outline.
- **Disabled main button:** a solid dim lime (22% lime on panel) with faded text, instead of a dashed grey outline. The dashed outline in the most prominent spot read as broken. The dim lime still says "this is the next step, not ready yet", and the sentence above it still says why. No new hue, so lime stays the one action colour.
- **More colour without breaking the colour rules:** home kit blue (team colour, never an action) now fills the Lineup progress bars, the match badge on Home and the profile avatar. The confirmed tick on Booking confirmed sits on a soft green tint (green is still success only).
- **Lighter header:** the language mark lost its outline. It is a globe and the language mark in muted text, and highlights on hover, so the logo leads the header.
- **Map:** Leaflet measured its box once, so when the box changed size after loading (the phone frame settling, a rotation, a narrower window) part of the map stayed blank and price pins hung off the edges. The map now measures again whenever its box changes and fits all the pitches again, unless the person has already moved or zoomed it.
- **Checked:** `npm run contrast` now also covers text and muted text on the raised fill, the disabled button label, the kit bars and the success tint. Every pair passes AA in both modes. The Home stadium was not changed: it fills the first screen as designed.

## 11. Only pitches with a clear photo (2026-12-16)

- **Why:** the user felt the scraped photos made the app look bad. Many showed the pitch badly: dark or blurred night shots, tilted phones, views through a chain fence, or a person, bicycle, motorbikes, banner or building filling the frame. Home and the pitch page lead with the photo, so a weak photo makes the whole card look weak (aesthetic and minimalist design, Nielsen 8).
- **Rule:** a photo stays only if the pitch is the subject, lit, level and seen clearly. A pitch with no photo like that is removed.
- **Result:** 9 of the 21 pitches remain, with 11 photos: 16 Ab, Aso, Dolarawa, Dream City, Farmanbaran, Handasa (2), Khukurk (2), Paytaxt and Qallay Nwe (one photo each, apart from Handasa and Khukurk). Removed: Akkad Ankawa, Ashti, Badawa Football Pitch, Badawa Stadium, Dostan, East Stadium, Football Yard, Hanasty, Hasarok, Leo Academy, Shamayl and Tablo Sky Play. The removed photos are still in the git history.
- **Trade-off:** fewer pitches on the map and the list, but every card now shows a real pitch. Nine is still enough to search, sort and compare.


## 9. Figma file brought in line with the app and the report brief (2026-12-16)

- **Seven pages, in the brief's order:** 01 Brief, 02 Wireframes, 03 Flows, 04 States, 05 Brand, 06 Components, 07 Final. A last page, "Kit (component masters)", holds the main components. The old "05 Flow map" frame moved onto 03 Flows.
- **Styles switched to Floodlit and Noto Sans.** The old dark green and Inter styles were renamed and re-coloured in place (for example Brand/Primary became Night/Action, lime), so every screen that used them changed with them. Text styles now follow 28 / 20 / 16 / 14 px, weights 400 and 600, line height 1.5. Day colours were added as styles too.
- **Label on lime is dark** (Night/On action, #0B1220), 14.03:1. The selected day and time are inverted (light on dark), like the app, so lime stays the one action colour.
- **New boards:** Brief (user, problem, two user stories, scope), States (loading, success, error, empty, each with why), Brand (logo, colour styles with hex and contrast, type styles, rules), Key screen alternatives (Lab 6 "button on every card" against the final "tap the card"), and low fidelity next to final for Find a pitch and Set up the lineup.
- **New components:** Topane/Input (Default, Focused, Error, Disabled) and Topane/Pitch card (Default, Pressed, Selected, Disabled).
- **The grey wireframes on 02 were made on 16 Dec** from the final screens, with colour and photos taken out. The real first draft (M1 task flows) is kept on the same page. Say this honestly in the report.
- **Still different from the app:** the Figma screens keep five tabs (Home, Matches, Map, Players, Account), the Welcome screen, the wallet and the drawn pitch pictures. The app has four tabs, real pitch photos and four languages. Explain this in Section 7.
