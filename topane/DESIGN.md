# Topane V1: design rationale and checklist

One idea in one sentence: **book a floodlit five-a-side pitch in Erbil and fill your team, without calling anyone.**

## The two tasks (the whole scope)

1. **Find and book a pitch slot** so I can reserve a field without calling the owner.
   Start: Find a pitch. Next: pitch and time. Then: review and pay. Done: booking confirmed.
2. **Set up my lineup and fill empty spots** so we have a full team and spectators can see who is playing.
   Start: My match. Next: find a player for a spot. Done: the spectator page.

Left out on purpose, for the report's "two features left out": player accounts and sign-in, and a match history or Matches tab. Others: reviews and chat.

## How each idea from `ideas/design-ideas.md` is used

| Idea | Where it lives |
|---|---|
| Checkered confirm button | `components/ConfirmButton.tsx` on Review and pay. A checkered ball rolls across in 1 s and leaves the checker behind it. Then a tick and "Confirmed" appear in the label colour. The text above the button says "Confirming your booking…". Under reduced motion: a short spinner, then the tick and the word. |
| Floodlit palette, Night and Day | `styles.css` tokens. Tailwind's own colours are switched off, so only palette colours can be used. Lime appears only on the one main button per screen. Red is used only for errors and green only for success. |
| Never colour alone | `StatusTag` always shows an icon and a word. Booked slots are crossed out and say "Booked". Lineup spots show a shape and a word: solid shirt "Confirmed", dashed shirt with a clock "Waiting", dashed circle "Open". |
| Noto Sans and Noto Sans Arabic, 400 and 600 | Self-hosted with `@fontsource`. Tailwind's text sizes are switched off, leaving only 28, 20, 16 and 14 px. Body line height is 1.5, and Arabic-script text gets 1.7 automatically. |
| No ALL CAPS, no middle dot | Sentence case everywhere. Lists are joined with commas and "and" (`joinWords`). |
| The ball mark | The logo is a ball split into checkered quarters, the same motif as the confirm button. "Topane" comes from "top", ball. |

### Decisions made while building, and conflicts flagged

- **Light success green changed from `#15803D` to `#166534`.** The old value measured 4.45:1 on the paper background, just under the 4.5:1 rule. This is the only palette change. Revert it in `styles.css` if you would rather keep the original and avoid green text on paper.
- **Map without Google.** A key can't be hidden in a public static site, and Google needs billing turned on. The map is Leaflet with OpenStreetMap tiles, darkened in Night mode. Google Places supplies the pitch data when a key is set.
- **Derived colours for decoration only.** These are mixes of palette colours: a divider line, a skeleton fill, the turf behind the lineup and the chalk lines. They never carry text or a state.
- **Headings are tighter than 1.5.** The 28 px title uses 1.25 and the 20 px heading 1.4, the usual typographic practice. All body and label text stays at 1.5.
- **Navigation has four tabs:** Home and Map (two ways into Task 1), Lineup (Task 2, with the booking card on top) and Account (simulated profile and Preferences). The tab for the current task stays marked on every step, and a pitch opened from the map keeps the Map tab marked. Phosphor icons: filled when active, regular otherwise, always with a label. Account is outside the two tasks: it only holds the language and appearance choices.
- **Four languages:** English, Sorani, Kurmanji and Arabic, switched from the language mark in the header or from Preferences. Right-to-left screens mirror; photos, pitch positions, the map and digits keep their real-world direction. The non-English text is a draft for a native speaker to check.
- **Team name is optional:** the only rule is 30 characters or fewer.
- **Spectators see "Captain", not "You".**

## Lecture criteria and where each is met

| Criterion (source) | Screen and behaviour |
|---|---|
| Named start per task (Lab 5) | Home or Map for Task 1 and Lineup for Task 2 in the nav; the Home banner leads to the lineup |
| One clear next step (Lab 5, Lecture 6) | One lime button per screen: Review booking, Pay and book, Set up your lineup, Find a defender, Open the spectator page |
| Back on every middle screen (Lab 5) | Header "Back" with a specific label (Back to pitches, Back to times, Back to lineup) |
| Done leads home (Lab 5) | Booking confirmed has "Back to pitches"; the logo goes home from every screen |
| Where am I, what's here, where can I go (Lecture 6) | Page titles; the tab marked by bold text, a bar and `aria-current`; titled sections |
| Feedback on every tap (Lab 6, Nielsen 1) | Pressed buttons go darker and smaller; selected day and time invert with a tick; Invite shows Sending, then Invited, then Joined; toasts confirm actions |
| Loading says what it is doing (Lab 6) | "Finding pitches near the city centre", "Loading photos, hours and free times", "Finding players near Ankawa", "Confirming your booking…", plus skeletons |
| Success says what worked, the details and the next step (Lab 6) | Booking confirmed: ID, team, payment, total, place, then "Next, fill your team"; "Your five is complete" |
| Error next to the field, with the rule, an example and the input kept (Lab 6, Lecture 5, Nielsen 9) | Team name (optional): over 30 characters shows "Keep the team name to 30 characters or fewer" next to the field, which turns red with an icon and keeps the text |
| Empty says why and offers an action (Lab 6) | No search match (Clear search); fully booked day (See the next day); no booking (Find a pitch); no players (Show all players); dead link or 404 |
| Button variants default, pressed, disabled (Lab 6) | `components/ui.tsx`. A disabled main button is a solid dim lime with faded text, so it still reads as the next step, always with a sentence saying why ("Pick a time to continue."). Secondary buttons are filled, with no outline |
| Prevent errors (Nielsen 5) | Booked times can't be picked; Pay stays off until the form is valid; the review screen re-checks the slot |
| User control and freedom (Nielsen 3) | Change time; Cancel invite; Remove from lineup with "Keep" as the easy option; Back everywhere |
| Recognition over recall (Lecture 4, Nielsen 6) | Day strip and time grid, no typing; the summary card before paying; "Played with you" and "Plays defender" filters |
| Consistency (Nielsen 4) | The same action keeps its name ("Invite", then "Invited"; "Confirm" then "Confirmed"); one Button, StatusTag and Page component |
| Aesthetic and minimalist (Nielsen 8, Lab 7) | One accent colour, one family, a 60-30-10 split of navy, panel and lime; the checkered ball is the single bold moment |
| Gestalt (Lecture 9) | Proximity groups (Afternoon, Evening, Late night); a common region on summary and detail cards; similarity in pins and tokens |
| Contrast 4.5:1 text, 3:1 UI (Lecture 9) | All 34 pairs pass in both modes; the lowest is 3.81:1 for borders on panels. Rerun with `npm run contrast` |
| Text 14 px or larger, line height 1.5 (Lecture 9) | Enforced by tokens; even the map attribution is 14 px |
| Targets 44×44 or larger (Lecture 6, Lecture 9) | Buttons are 48 px, icon buttons and chips 44 px, map zoom controls 44 px, slots 56 px |
| Map criterion | Home: interactive Leaflet map with pan, zoom, selectable pins (mouse, touch, Tab and Enter), a preview card, and a list and map side by side on tablets. On computers the app is shown inside a phone frame (see design-ideas.md, section 8). Pitch: gallery with swipe, arrows and keys, "2 of 4" counter and photo credit; address, rating, opening hours and Get directions |
| Reduced motion (Lab 6, design note) | Global CSS rule, plus a separate non-animated path in the confirm button |
| Feels alive (Lab 7) | The checkered roll; the tick pop; live reply simulation with a toast when a player joins |

## Self-review loop

Pass 1, after the first full build, scored against both checklists (pass, or the gap):

| # | Gap found | Fix |
|---|---|---|
| 1 | Map tiles showed "API key required" (CARTO now needs a key) | Switched to OpenStreetMap tiles with a Night filter |
| 2 | Toasts covered the sticky main button | Toasts moved under the header |
| 3 | Nav lost its active tab on middle screens (where am I) | The tab is marked by task, not by URL |
| 4 | Spectator page said "You" for the captain | Shows "Captain" when read only |
| 5 | Light success green was 4.45:1 on paper | Darkened to `#166534` (flagged above) |
| 6 | Defender and goalkeeper labels overlapped at 375 px | Taller pitch, rows spread out |
| 7 | Search placeholder was cut off on phones | Shorter placeholder |
| 8 | The review screen would flash "time not free" while confirming | The screen is locked once confirming starts |
| 9 | A Remove dialog link pointed to a spot that was not open yet | Link removed |

Pass 2: re-tested both tasks end to end on desktop, on a 375 px phone and in light mode. No outstanding gaps.

## Final checklist

- [x] Only the two tasks; every screen belongs to Task 1 or Task 2
- [x] Both tasks work end to end in the browser (tested on desktop, phone and light mode)
- [x] Named start, one next step, Back on middle screens, Done leads home
- [x] Loading, success, error and empty states on every screen with data
- [x] Default, pressed and disabled button variants
- [x] Never colour alone: icon and word on every state
- [x] Contrast AA in Night and Day (computed)
- [x] Text 14 px or larger; targets 44 px or larger
- [x] Focus ring on everything; skip link; focus moves to each new screen's title
- [x] Responsive from 375 px to desktop
- [x] Interactive map with selectable pins and a pitch detail view with a photo gallery
- [x] Keys only from `.env`, never in the code; saved data clearly marked (simulated prices and free times, photos credited to Google Maps)
- [x] No ALL CAPS, no middle dots
- [x] Simulated: no real money, sign-in or personal data
- [x] Type check and production build pass

### Not verified yet

- The Google Places path is written but untested, because there is no key yet. Test it once you add one.
- Reduced motion was checked in the code, not in a browser with the setting turned on.
- No test with a real screen reader yet; the labels and live regions are in place.
