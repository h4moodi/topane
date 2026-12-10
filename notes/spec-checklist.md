# Topane spec checklist

Edit this in your own words. Tick a box when that item is decided, and write your answer under it. The full task and screen list is in `app-tasks-and-screens.md`.

## Part 1: Global decisions (settle these first)

- [ ] **Typeface and type scale.** Which font(s), and the sizes for headings, body and labels. Body text is at least 14 px. Lines are 50–75 characters.
  - My answer:
- [x] **Language and text direction.** English only, or also Kurdish and Arabic (right-to-left layout)?
  - My answer: i want all three of english arabic and kurdish. so i need a right to left layout to work as well. 
- [ ] **Logo and brand mark.** What it looks like, or whether there is one yet.
  - My answer: i will make one soon. 
- [x] **Target device.** Phone first (375 px wide), or also desktop?
  - My answer:phone first, i dont plan on having desktop users for now. 
- [ ] **Icon set and label rules.** Which icons, and when an icon needs a text label.
  - My answer:i will pull an icon set that is most easy on the eyes so TBD 
- [ ] **Spacing and grid.** Base spacing unit, and the layout grid.
  - My answer: Cards that show the pitches in the main screen. 
     kind of like moodle but with a 2 column grid layout. 
- [x] **Colour palette.** Lime action, Floodlit Night and Floodlit Day (see `palette.md`). Confirm or change.
  - My answer:Confirm on these. 
- [x] **Motion rules.** How long the checkered roll and the tick take, and what happens with reduced motion.
  - My answer:about 1 second just something cool to see while people book. 
- [x] **Simulated payment outcome and states** Which outcomes the demo shows (success, slot taken, network failure) and how the user triggers each.
  - My answer:i want to see confirmed bookings, canceled bookings, payments confirmed and declined, pitches being available/unavailable, also an ongoing game state while viewing lineups and lastly how much time left till a persons match is coming. maybe even a notification reminder for upcoming bookings or open bookkings in a specific day and field for starred pitches. 
- [ ] **Demo data.** Pitch names, player names, times, time zone (Erbil, UTC+3), and 12-hour or 24-hour time.
  - My answer: 
- [ ] **Testing plan.** Who tests, which tasks, and what to measure.
  - My answer:
- [ ] **Report and presentation mapping.** Figma pages 01–07, screenshot captions, four Nielsen heuristics, before and after fixes.
  - My answer:

## Part 2: Per-screen spec (one screen at a time)

Copy this block for each screen. Start with Screen 1, then go in order.

### Screen __: __________ (Task __)

- **Purpose.** Which task this serves, and what the user gets from it:
- **Entry and exit.** Where the user comes from, and where they go next:
- **Content.** Each label, field and button, with sample text:
- **Actions.** What each action does, and what happens next:

---

### Screen 1: Home / pitch list (Task 1)
- **Purpose.** Which task this serves, and what the user gets from it:
 users get to see what pitches are closest and available to them in proximity, plus prices and images of the pitches in cards on a grid layout. 
- **Entry and exit.** Where the user comes from, and where they go next:entry is a 3d design and exits are going into a pitch card or any other page for different purposes
- **Content.** Each label, field and button, with sample text:home page has an initial 3d design that when scrolling down into the cards shows a pitch with players on it and shows a smooth motion of a kicked ball. home page also has a searching mechanism for looking at specific pitches.
- **Actions.** What each action does, and what happens next: clicking a pitch card takes you to that pitches details. 
### Screen 2: Map view (Task 1)
### Screen 3: Pitch detail and time slots (Task 1)
### Screen 4: Review and pay (Task 1)
### Screen 5: Booking confirmed (Task 1)
### Screen 6: Lineup view (Task 2)
### Screen 7: Find players / fill spot (Task 2)
### Screen 8: Spectator card (Task 2)
### Screen 9: My bookings list (Task 3)
### Screen 10: Booking detail, with cancel dialog (Task 3)
### Screen 11: Invites (Task 4)
### Screen 12: Owner calendar (Task 5)
### Screen 13: Owner day view (Task 5)
### Screen 14: Owner booking detail (Task 5)
### Screen 15: Account / role switch (access)
