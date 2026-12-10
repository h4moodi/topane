# Topane: Change Spec (v1)

Paste everything below the line into the chat that built the app.

---

```
You gave me an accurate inventory of the Topane app. Below is a list of changes, in priority order.

GROUND RULES
- Change ONLY what's listed here. Keep every other screen, feature, route, test, piece of mock data and visual token as it is. Don't refactor unrelated code or switch libraries.
- Keep the existing mock data (8 pitches, players, Nov dates). Don't replace it.
- Work one priority group at a time (P1, then P2, then P3). After each group: run the tests and the typecheck, run the app at 390x844, and report each item as DONE or NOT DONE with a one-line note and a screenshot where it's visual. Then stop and wait for me before starting the next group.
- The judging criteria are HCI only: usability, look and flow efficiency. No backend, real payments or real sharing.

==================================================
P1: HOME 3D PERFORMANCE AND VISIBILITY
==================================================

P1.1 Hero content is visible without the intro animation
Problem: the headline, search and stats start at autoAlpha 0 or masked, and stay hidden if the intro doesn't run.
Change: render the hero text, search and stats fully visible by default. The GSAP intro is an enhancement only: it may animate FROM a hidden state only once it is actually running, and if it hasn't run within 1 s of mount, the content must already be visible.
Check: with animations blocked or the tab in the background, the headline, search and stats are visible on first paint.

P1.2 Stop rebuilding the 3D scene on every visit to Home
Problem: geometry and all canvas textures (four 2048x1257 canvases, per-pixel normal/AO maps) are regenerated on the main thread every time Home remounts.
Change: build the textures and the merged player/stand/goal geometry once per session and cache them at module level, so returning to Home reuses them. Don't dispose cached assets on unmount. On coarse-pointer devices, generate the pitch canvases at 1024 wide instead of 2048. Generate the textures in small chunks (for example with requestIdleCallback) or in an OffscreenCanvas worker if available, so no single task blocks the main thread for more than about 50 ms.
Check: navigating Home -> Matches -> Home a second time produces no long task over 100 ms in the Performance panel, and the scene appears with no visible delay.

P1.3 Render on demand, not always
Problem: frameloop is "always" while the hero is visible.
Change:
- Use frameloop "demand". Call invalidate() on scroll changes, and keep invalidating only while the damped camera is still moving toward its target (stop once it settles within a small threshold).
- Phones (coarse pointer): remove the idle sideways drift, so a still screen means zero frames rendered.
- Desktop: the idle drift may stay.
- Make "Pause camera" really pause: on press, stop rendering completely (frameloop "never") and freeze the drift. Scrolling while paused should not move the camera. Hide the button on phones, since there's no drift to pause there.
Check: on a phone viewport with the screen still, the frame counter stops increasing. On desktop, pressing "Pause camera" stops all rendering.

P1.4 Lighter scene on phones
Change, for coarse-pointer devices only (desktop unchanged):
- Turn off bloom post-processing.
- Use one shadow-casting light, not two, with a 512 shadow map.
- Cut grass tufts from 7,000 to about 2,500.
- Cap the pixel ratio at 1.5 (already the case; keep it).
Check: in Chrome DevTools with 4x CPU throttling at 390x844, scrolling Home holds roughly 50+ fps, with no stutter when the sheet arrives.

P1.5 Ball follows the home team's passing move as you scroll
This replaces the current single arc from the tackle.
Change:
- Arrange the HOME players in the 1-1-2-1 formation (GK, DEF, MID, MID, FWD), matching the lineup screens. Away players stay as defenders around them.
- Map the ball's path to scroll progress as a passing move: GK -> DEF -> MID -> MID -> FWD -> into the far net. The goal lands as the content sheet reaches its stop point (progress about 0.96).
- Scrolling back up runs the move in reverse.
- Keep the existing camera path, guardrail and reduced-motion behaviour (ball stays on the centre spot under reduced motion).
- The page must always scroll normally: the animation only follows the scroll position and never pins, locks or slows scrolling.
Check: scrubbing the scroll up and down moves the ball smoothly through the five players in order and scores at the end, with no scroll-jacking.

P1.6 Show that the content sheet is there
Problem: the 70%-height spacer means nothing on the first screen hints that pitches are below it.
Change: reduce the spacer so the top ~72 px of the content sheet peeks above the tab bar on first load, showing the "8 nearby · Pitches near you" heading and a small down chevron. Tapping the peek smooth-scrolls to the sheet (instant under reduced motion).
Check: at 390x844 with no scrolling, the sheet's heading is visible above the tab bar.

==================================================
P2: HCI CONSISTENCY, NEW FEATURES AND HONEST FEEDBACK
==================================================

P2.1 Kit colours: one meaning per colour
Problem: orange is the primary-action colour, but it's also the home kit in 3D and the away kit in 2D. Home is blue in 2D and orange in 3D.
Change:
- Home kit = blue #2f6bdf with navy trim, everywhere (3D and 2D). The keeper stays yellow.
- Away kit = chalk/white with a dark outline, everywhere (3D and 2D).
- Update the 2D formation key dots to match.
- Orange is now reserved for actions and the selected state only.
Check: no orange shirts on any screen. 3D and 2D kits match.

P2.2 One primary (orange-filled) button per screen
Change:
- Home: "Search" is the only orange-filled button. "Fill your lineup" / "View lineup" and the bottom "Find a pitch" use the secondary style.
- Fill Pitch Spot and Players: per-row "Invite" buttons use the secondary style with a "+" icon and orange text. "Invited" shows a check icon and the text "Invited" in an amber outline. "View Lineup" stays the only primary on the invite screen. Players uses the exact same row-button styles as Fill Pitch Spot.
- Update the design note in styles.css so it matches reality.
Check: on every screen, at most one orange-filled button is visible.

P2.3 List / Map toggle where pitches are listed
Change:
- Add a "List | Map" segmented control (same look as the Matches tab switch) to:
  - Home's "Pitches near you" section header.
  - Find a pitch, under the search and above the filter chips.
- The Map view reuses the existing Map screen's schematic SVG map component. Don't build a second map.
- On Find a pitch, the search text, size/facility filters and sort apply to both views (pins are filtered too), and the view is stored in the URL (view=map) so Back restores it.
- Tapping a pin opens a bottom sheet with that pitch's card plus the next 3 free slots today (or the first day with free slots) as slot chips, and a "View all times" link to the pitch details.
- Tapping a slot chip goes straight to Review (/book/:pitchId/:date/:hour). That makes the map route pin -> slot -> Pay = 3 taps.
- Add the same pin bottom sheet to the existing Map tab, for consistency.
Check: from Home, a booking can be made through the map in 3 taps after switching to Map. List and Map show the same filtered set.

P2.4 Celebration ball on the confirmation screen
Change:
- When "Booking confirmed" opens for a new booking, a 2D SVG football (not three.js) rolls and spins across the screen once from left to right in about 1 s, after the tick finishes drawing.
- It is a pointer-events:none overlay. It never delays, covers or blocks the confirmation text, the cards or "Set Up Match Lineup", which are tappable straight away.
- It plays once per booking (track it per booking slug, so revisits don't replay it).
- It's skipped completely under reduced motion (system or Account setting).
Check: it plays once on a new booking, doesn't replay on refresh or revisit, and never plays with Reduce motion on.

P2.5 Honest confirmation for cash
Problem: "Cash at venue" shows "Paid with" and a green success chip, though nothing was paid.
Change: for cash, label the row "Payment", show an amber chip "Pay at venue", and add the line "35,000 IQD due at the venue" (use the actual total). FastPay keeps the green "Payment success".
Check: a cash booking never shows a green paid state.

P2.6 Back goes back
Problem: Back buttons go to fixed routes (for example, Pitch details always goes to Find a pitch, even from Home or Map).
Change: Back uses browser history when there is an in-app previous entry, and falls back to the current fixed route when there isn't (deep link or refresh). Keep the existing replace behaviour after Pay, so Back from the confirmation never returns to Review.
Check: Home -> pitch -> Back returns to Home. Map -> pitch -> Back returns to Map.

P2.7 Toasts below the top bar
Change: on phones, position toasts below the 56 px top bar plus the safe-area inset plus 8 px, so they never cover the wordmark or "Erbil, Iraq".
Check: at 390x844, a toast and the top bar never overlap.

P2.8 Accessibility fixes
- Interactive borders: add a token (for example line-strong) of at least 3:1 contrast against night and panel. Use it for input, unselected chip, unselected date and unselected slot borders. Cards can keep the current line colour.
- Booked and Started slots: make them focusable with aria-disabled="true" and an accessible name like "5:00 PM, booked", so keyboard and screen-reader users hear why they can't pick them. Activating one does nothing.
- Touch targets: make every control at least 44x44 px (visible size can stay smaller if the hit area is 44). This covers the filter/position chips, sort select, Invite buttons, "Change" links, Get directions, Matches tabs, search clear (x) and the Reduce-motion switch.
- Formation pitch: show invited players with a small clock icon and the text tag "Invited" under the name, not just amber colour, a pulse and opacity.
Check: report contrast ratios for line-strong and list any control still under 44 px.

==================================================
P3: POLISH (only after P1 and P2 are confirmed)
==================================================
- Highlight the tab the booking flow started from (Map stays highlighted when booking from Map).
- Add a "Skip to content" link.
- Trap focus inside the Reset confirmation, and return focus to the button afterwards.
- Arrow-key support on the Matches tabs and the new List/Map switch (roving tabindex).
- Move the stray const in Account.tsx below the imports.
- Remove the 11 empty improvements/ folders.

OUT OF SCOPE (don't change)
Backend, accounts, real payments, real invitations, shareable spectator links, decline/expiry paths, the fake "booked" hash, the pre-filled lineup players, and the 7-a-side pitch data.

FINAL REPORT
When I confirm a group is done, give me: the new bundle sizes (main and PitchScene, raw and gzip), the Home fps at 390x844 with 4x CPU throttling, and before/after screenshots of Home (top and scrolled), the Map view, Fill Pitch Spot and Booking confirmed.
```
