# Topane Improvement Log

**Started:** 2026-12-09 15:30 (AST)
**Project:** CSE304 HCI Coursework - Topane Prototype
**Scope:** 15 screens across 5 tasks + Account switch

---

## Summary Table

| # | Screen | Task | Principle | Severity | Status |
|---|--------|------|-----------|----------|--------|
| 1 | Home | 1 | Tap targets (Lecture 9) | 3 | In progress |
| 2 | Home | 1 | Pause camera hidden on mobile (P1.3) | 2 | Pending |
| 3 | Pitch Detail | 1 | Slot states & constraints (Book ch.1) | 2 | Pending |
| 4 | Review | 1 | Cash payment honesty (P2.5) | 2 | Pending |
| 5 | Confirmation | 1 | Celebration ball (P2.4) | 1 | Pending |
| 6 | Lineup | 2 | Invited state visibility (P2.8) | 2 | Pending |
| 7 | Invite | 2 | Row action consistency (P2.2) | 2 | Pending |
| 8 | Spectator | 2 | Read-only clarity | 1 | Pending |
| 9 | Matches (My Bookings) | 3 | Empty state, cancel flow | 2 | Pending |
| 10 | Booking Detail | 3 | Shared component with owner | 1 | Pending |
| 11 | Invites | 4 | Accept/decline on card | 2 | Pending |
| 12 | Owner Calendar | 5 | Calendar view, filters | 2 | Pending |
| 13 | Owner Day View | 5 | Slot states | 2 | Pending |
| 14 | Owner Booking Detail | 5 | Shared with player detail | 1 | Pending |
| 15 | Account / Role Switch | Access | Role switch, settings | 2 | Pending |

---

## Detailed Entries

### Entry 1: Home - Pitch Card Tap Targets Too Small
**Time:** 2026-12-09 15:35
**Screen:** Home / Pitch List (Task 1)
**Principle:** Tap targets at least 44×44px (Lecture 9); Affordance (Book ch.1, Lecture 1)
**Problem:** Pitch cards in the list view use a `<Link>` inside an `<h3>` with `after:absolute after:inset-0` for focus styling, but the actual clickable area is only the pitch name text (~17px height). The whole card appears clickable but isn't.
**Severity:** 3 (blocks Task 1 - users can't reliably tap pitches on mobile)
**Change:** Make the entire PitchCard a clickable link by wrapping the article content in the Link, with `min-h-[44px]` hit area and proper focus-visible ring.
**Before screenshots:** improvement-evidence/01-home-before-phone.png, improvement-evidence/01-home-before-desktop.png
**After screenshots:** improvement-evidence/01-home-after-phone.png
**Contrast ratios:** N/A
**Status:** Done

### Entry 2: Home - Pause Camera Button Visible on Mobile
**Time:** 2026-12-09 15:40
**Screen:** Home (Task 1)
**Principle:** P1.3 from change spec - "Hide the button on phones, since there's no drift to pause there"
**Problem:** The "Pause camera" button renders on mobile (coarse pointer) but should be hidden since there's no idle drift on phones.
**Severity:** 2 (visual clutter, wastes screen space)
**Change:** Add `hidden md:flex` or `md:hidden` opposite to show only on desktop.
**Before screenshots:** improvement-evidence/01-home-before-phone.png
**After screenshots:** TBD
**Status:** Pending

### Entry 3: Home - Hero Content Visibility (P1.1)
**Time:** 2026-12-09 15:45
**Screen:** Home (Task 1)
**Principle:** P1.1 - "render the hero text, search and stats fully visible by default"
**Observation:** Hero title, search, and stats are visible on first paint (opacity: 1). The intro animation enhancement works correctly - content is not hidden waiting for animation.
**Severity:** 0 (already compliant)
**Status:** Verified - no change needed

### Entry 4: Home - Sheet Peek (P1.6)
**Time:** 2026-12-09 15:50
**Screen:** Home (Task 1)
**Principle:** P1.6 - "reduce the spacer so the top ~72 px of the content sheet peeks above the tab bar"
**Observation:** The sticky peek at y=708, height=72px shows "8 nearby · Pitches near you" above the tab bar. Working correctly.
**Severity:** 0 (already compliant)
**Status:** Verified - no change needed

---

## Needs User Decision

1. **Brand colours beyond spec** - The spec defines night, panel, chalk, bib (orange), turf, amber, danger. Any new colours need approval.
2. **Logo design** - Currently "Topane." text wordmark. If a logo is needed, user must decide.
3. **Font choices** - Currently Archivo Variable only. Any second font needs approval.

---

## Proposed, Not Built

1. **Owner calendar month/week toggle** - Spec mentions "week or month view" but not designed yet.
2. **Spectator share link** - Out of scope per spec (no real sharing).
3. **Decline/expiry paths for invites** - Out of scope per spec.

---

## Verification Checklist

- [ ] npm run typecheck passes
- [ ] npm test passes
- [ ] Before/after screenshots at 390×844 for each change
- [ ] Before/after screenshots at desktop width for each change
- [ ] Contrast ratios recorded for any colour changes
- [ ] Tap targets ≥44×44px verified
- [ ] No broken functionality after changes