# Topane typography (decided)

**Decided:** Noto Sans for English, Noto Sans Arabic for Arabic and Kurdish. Confirmed by the user.
**Status:** the font is applied to the app (`topane/src/styles.css`, loaded in `topane/src/main.tsx` from the local `@fontsource` packages). The type scale below is not yet applied to the screens.

## Rule: never use the middle dot

Do not use the middle dot (·) as a separator anywhere in the app, in sample text or in the notes. Use a comma, a line break, or the word "and" instead. Example: write "Confirmed, Waiting, Problem", not "Confirmed · Waiting · Problem".

## Sources

- Lecture 9, Typography: one or two typefaces, sans-serif on screens, a type scale, body text 14 px or more (16 px for long text), 50–75 characters per line, line spacing about 1.5, left-aligned body text, avoid long ALL CAPS, and show importance with size and bold rather than more typefaces.
- Lecture 9, Text size and zoom: text must still work when made bigger. It wraps, boxes grow, and nothing is cut off or overlaps.
- Lecture 4, Reading: ALL CAPITALS remove word shape, so they slow reading.
- Lecture 6 and Lecture 9: touch targets at least 44 × 44 px.
- WCAG 2.2, principle 3.1 (book, Chapter 1): make text readable and understandable.

## Typeface

- **Latin (English):** Noto Sans.
- **Arabic and Kurdish (Sorani):** Noto Sans Arabic. It is designed to match Noto Sans, so the two look like one family.
- Both are free from Google Fonts.
- **Kurdish check (done):** all 21 Kurdish and Arabic-script letters used in Sorani were found in the font's Arabic subset, including ڕ ڵ ۆ ێ ە ڤ گ. A test page rendered Kurdish and Arabic text correctly.
- **Mixed-direction text:** English inside a Kurdish or Arabic sentence can move punctuation to the wrong side. Set `dir="auto"` on each text element so each line takes its own direction.

## Weights

- **Regular (400):** body text.
- **SemiBold (600):** headings, buttons, and the active tab.
- Only these two weights.

## Type scale (px)

| Use | Size | Weight | Line height |
|---|---|---|---|
| Page title | 28 | SemiBold | 1.2 |
| Section heading | 20 | SemiBold | 1.3 |
| Body and button labels | 16 | Regular (body), SemiBold (buttons) | 1.5 |
| Labels, tabs, chips, captions | 14 | Regular | 1.5 |

- Nothing is smaller than 14 px.
- Body text is 16 px, as Lecture 9 recommends for long text.
- Five tab labels at 14 px fit a 375 px phone width.

## Layout rules

- **Line length:** 50–75 characters per line. Cap text blocks at about 65 characters.
- **Alignment:** left-aligned for English, right-aligned for Arabic and Kurdish. Use logical layout properties so the screen mirrors for right-to-left text.
- **No justified text.**
- **No ALL CAPS.** Use bold and size for emphasis instead.
- **Arabic and Kurdish line height:** 1.7, not 1.5. These scripts have taller letters that need more room. This is my addition to the lecture rule, so test it.

## Text that grows

- Set sizes in relative units (rem), so the text follows the user's text-size setting.
- Text wraps onto a new line. Boxes and buttons grow with it. Nothing is cut off or overlaps.
- Test every screen with large text on the phone before accepting it.

## Buttons and touch targets

- Button labels: 16 px SemiBold.
- Buttons and tappable items are at least 44 px tall.
