# Topane: tasks, reach and screen workflows

Status: Tasks 1 and 2 are confirmed from the M1 brief. Tasks 3, 4 and 5 were chosen on 9 Dec 2026. Decisions recorded: invites on one screen, Map kept, owner access through the Account role switch (Option A). Screen count settled at 15. Open items are listed under "Global decisions still needed" at the end.

## Reach (scope)

**Users**
- Player: books pitches, builds lineups, invites players, responds to invites, manages own bookings.
- Spectator: views a shared lineup card.
- Pitch owner: views bookings on a calendar (new role, Task 5).

**In scope**
- Find and book a pitch slot, from the list or the map (simulated payment, no real money).
- Build a match lineup and fill empty spots by inviting players.
- Show the final lineup to spectators.
- Manage your own bookings (Task 3).
- Respond to lineup invites (Task 4).
- Owner calendar: see which bookings each pitch has, who booked, and when (Task 5). Owners see the player's name and booking time only, not payment details.

**Deliberately left out** (name these in the report)
- Real payments and card handling.
- Chat or messaging between players.
- Turn-by-turn navigation (only an external "Get directions" link).
- Real sign-in and accounts (roles are demo switches).
- Owner back office beyond viewing bookings: no editing pitches, prices, opening hours or payouts.
- Rating pitches after a match (considered, not chosen).

**Rule from the brief:** every screen must belong to a task. Screens that do not serve a task are removed or listed as out of scope.

## Task 1: Find and book a pitch slot (confirmed)

User story: As a 5-a-side player, I want to find and book an available pitch slot, so that I can reserve a field without calling the owner.

Workflow:
1. Home / pitch list (entry point)
2. Map view (alternative entry: pins show pitches; tap a pin to open its detail)
3. Pitch detail and time slots
4. Review and pay (simulated)
5. Booking confirmed, then continue to Task 2

States: empty (no pitches or slots), error (slot taken before payment), loading, success.

Screens: **5** (4 plus Map view)

## Task 2: Set up lineup and fill empty spots (confirmed)

User story: As a 5-a-side player, I want to set up my match lineup and fill empty spots, so that we have a full team and spectators can see who is playing.

Workflow:
1. Lineup view (formation with confirmed players and empty spots), reached from Task 1 confirmation
2. Find players / fill spot (invite a player to an empty position)
3. Lineup updated with an "invited" tag
4. Spectator card (final lineup, pitch, time), a shared view

States: empty (no players yet), loading, error (invite failed), success.

Screens: **3** (Lineup view, Find players / fill spot, Spectator card)

## Task 3: Manage my bookings (chosen)

User story: As a player who has booked a pitch, I want to see my bookings and cancel one, so that I can free the slot if plans change.

Workflow:
1. My bookings list (upcoming and past). Reuses the current Matches tab.
2. Booking detail (pitch, time, lineup link)
3. Cancel confirmation (dialog, not a full screen)
4. Booking cancelled; the slot shows as free again

States: empty (no bookings), error (cancel failed), success.

Screens: **2** full screens plus **1** dialog

## Task 4: Respond to a lineup invite (chosen)

User story: As a player invited to fill a spot, I want to accept or decline the invite quickly, so that the organiser knows who is coming.

Workflow:
1. Invites screen (one screen). Each invite card shows pitch, time and spot, with accept and decline on the card. Reuses the current Players tab.
2. Result shown on the card: joined or declined; the lineup updates

States: empty (no invites), error (response failed), success.

Screens: **1**

## Task 5: Owner views bookings on a calendar (chosen)

User story: As a pitch owner, I want to see on a calendar which bookings I have, who booked them and when, so that I can manage my pitch without phone calls.

Workflow:
1. Owner calendar: week or month view, with a filter by pitch
2. Day view: each time slot shows booked (player name) or free
3. Owner booking detail: who booked, pitch, time, lineup status
4. Back to the calendar

States: empty (no bookings that day), loading, error (calendar failed to load), success.

Screens: **3** new screens (Owner calendar, Day view, Owner booking detail). Owner booking detail can share a component with Task 3's booking detail, which saves one screen in the count.

## Access for the owner role (chosen: Option A)

There are no real accounts, so the owner view uses a demo role switch.
- **A. Chosen.** Account is one screen with an "I am a pitch owner" switch and simple settings. Adds **1** screen. The owner calendar is reached from there.
- **B. Not chosen.** A separate owner tab appears after a demo switch on the Home screen.

## Screen count

| # | Screen | Task | Status |
|---|---|---|---|
| 1 | Home / pitch list | 1 | confirmed |
| 2 | Map view | 1 | confirmed |
| 3 | Pitch detail and time slots | 1 | confirmed |
| 4 | Review and pay | 1 | confirmed |
| 5 | Booking confirmed | 1 | confirmed |
| 6 | Lineup view | 2 | confirmed |
| 7 | Find players / fill spot | 2 | confirmed |
| 8 | Spectator card | 2 | confirmed |
| 9 | My bookings list | 3 | chosen |
| 10 | Booking detail | 3 | chosen |
| 11 | Invites | 4 | chosen |
| 12 | Owner calendar | 5 | chosen |
| 13 | Owner day view | 5 | chosen |
| 14 | Owner booking detail | 5 | chosen |
| 15 | Account / role switch | access | chosen (Option A) |

Not counted as task screens:
- Cancel confirmation dialog (Task 3)
- Not-found page (error route)
- Tab bar

**Totals**
- Tasks 1 and 2: 8 screens.
- Tasks 3, 4 and 5 plus the Account switch: 7 screens.
- **Total: 15 screens.**
- 14 if the owner booking detail shares a component with the player booking detail.

## Current app tabs and what to do with them

| Tab | Decision |
|---|---|
| Home | Keep: Task 1 entry (pitch list) |
| Map | Keep: alternative way to find pitches for Task 1 |
| Matches | Becomes My bookings (Task 3) |
| Players | Becomes Invites (Task 4) |
| Account | Becomes the role switch (player or pitch owner) and settings. Option A. |
| Owner calendar | No separate tab. Reached from Account after switching to pitch owner. |

## Per-screen work list (work through one at a time)

Order follows the user journey: Task 1 first, then 2, 3, 4, 5 and Account.

| # | Screen | Task | Wireframe | States to specify |
|---|---|---|---|---|
| 1 | Home / pitch list | 1 | built (grey) | empty, loading, error |
| 2 | Map view | 1 | built (grey) | empty, loading, error |
| 3 | Pitch detail and time slots | 1 | built (grey) | no slots, slot taken, loading |
| 4 | Review and pay | 1 | built (grey) | slot taken before payment (error), success |
| 5 | Booking confirmed | 1 | built (grey) | success, then link to lineup |
| 6 | Lineup view | 2 | built (grey) | empty, loading, error |
| 7 | Find players / fill spot | 2 | built (grey) | empty, invite failed (error), success |
| 8 | Spectator card | 2 | built (grey) | no lineup yet, loading |
| 9 | My bookings list | 3 | built (grey) | empty, error, success |
| 10 | Booking detail (with cancel dialog) | 3 | built (grey) | cancel failed, cancelled, slot freed |
| 11 | Invites | 4 | built (grey) | empty, response failed, success |
| 12 | Owner calendar | 5 | built (grey) | empty, loading, error |
| 13 | Owner day view | 5 | built (grey) | empty day, loading |
| 14 | Owner booking detail | 5 | built (grey) | loading, error |
| 15 | Account / role switch | access | built (grey) | to decide |

"Built (grey)" means the low-fidelity wireframe exists in the app. It has not been reviewed yet.

**Template for each screen** (fill in one screen at a time):
1. Purpose and task it serves.
2. Entry and exit links.
3. Content: each label, field and button, with sample text.
4. Actions and what each one does.
5. States, each with its example text.
6. HCI principles it uses, named with the lecture or book source (from `hci-principles.md`).
7. Accessibility checks: contrast (4.5:1 text, 3:1 UI), 44 × 44 px targets, text 14 px or more, labels on icons, colour never the only signal.
8. Palette roles used (from `palette.md`).
9. Open questions.

## Global decisions still needed (before most screens)

These apply to every screen, so settle them first:
1. **Typeface and type scale.** One or two fonts, 14 px minimum body text, 50–75 characters per line (Lecture 9).
2. **Language and text direction.** English only, or Kurdish/Arabic too (which needs right-to-left layout)?
3. **Logo and brand mark.** Still open in the improvement log.
4. **Target device.** Phone first (375 px wide), or also desktop?
5. **Icon set and label rules.** Which icons, and when an icon needs a text label.
6. **Spacing and grid.** A spacing scale (for example 4 px base) and the layout grid.
7. **Motion rules.** Duration of the checkered roll and the tick, and the reduced-motion behaviour (`palette.md`).
8. **Simulated payment outcomes.** Which outcomes the demo can show (success, slot taken, network failure) and how the user triggers each.
9. **Demo data.** Pitch names, times and player names, with time zone (Erbil, UTC+3) and 12-hour or 24-hour time.
10. **Error and empty-state wording style.** Plain, short, and says what to do next (Nielsen's "help users recognise, diagnose and recover").
11. **Testing plan.** Who tests, which tasks, and what to measure (Lectures 7 and 8).
12. **Report and presentation mapping.** Figma pages 01–07, screenshot captions, four Nielsen heuristics, and before/after fixes, as the coursework requires.
