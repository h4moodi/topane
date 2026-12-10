# Topane languages (decided)

**Decided:** four languages. Claude writes the Kurdish and Arabic text.

| Language | Script | Direction | Font |
|---|---|---|---|
| English | Latin | left to right | Noto Sans |
| Arabic | Arabic | right to left | Noto Sans Arabic |
| Kurdish Sorani | Arabic script | right to left | Noto Sans Arabic |
| Kurdish Kurmanji | Latin (Hawar alphabet: ç ê î ş û) | left to right | Noto Sans |

## What this means for the design

- Two directions. English and Kurmanji are left to right. Arabic and Sorani are right to left, so the layout mirrors for them: back arrows, tab order, and text alignment.
- Kurmanji uses the Latin letters ç ê î ş û. Noto Sans covers them, so Kurmanji uses the English font, not the Arabic one.
- Each text element uses `dir="auto"` so mixed text (for example an English pitch name inside a Sorani sentence) keeps its punctuation in the right place.
- Arabic and Sorani text uses a line height of 1.7 (see `typography.md`).

## Translation note

Claude writes the Arabic, Sorani and Kurmanji text. A native speaker should read it before the class demo, because machine-written text can be grammatically right but still sound unnatural.

## Still to decide

- Where the language switch lives. Account is the natural place.
- Digits for Arabic and Sorani: Western (0–9) or Eastern Arabic (٠–٩).
- Date and time format for each language.
