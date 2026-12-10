# Topane palette (decided)

**Decided:** Option A, Floodlit, with lime as the action colour. Dark mode and light mode.
**Status:** recorded in the notes only. Not yet applied to the app.

## Dark mode (Floodlit Night)

| Role | Hex | Use | Contrast |
|---|---|---|---|
| Base | `#0B1220` | Screen background | |
| Panel | `#131D31` | Cards, sheets | |
| Text | `#F1EFE6` | Headings, body | 16.3:1 on base |
| Secondary text | `#9AA6B8` | Hints, labels | 7.6:1 on base |
| Border | `#6B7896` | Inputs, buttons, slots | 4.2:1 on base |
| Action (volt) | `#B5F23D` with label `#0B1220` | The one main button per screen | 14.0:1 |
| Success | `#4ADE80` | Confirmed, paid | 10.7:1 on base |
| Waiting | `#FBBF24` | Invited, pay at venue | 11.2:1 on base |
| Error | `#FF7A7A` | Problems only | 7.4:1 on base |
| Home kit | `#2F6BDF` | Pitch illustration only | graphic |

## Light mode (Floodlit Day)

| Role | Hex | Use | Contrast |
|---|---|---|---|
| Base (paper) | `#F4F1EA` | Screen background | |
| Panel | `#FFFFFF` | Cards, sheets | |
| Text (ink) | `#0B1220` | Headings, body | 16.6:1 on base |
| Secondary text | `#4B5870` | Hints, labels | 6.4:1 on base |
| Border | `#6B7896` | Inputs, buttons, slots | 3.9:1 on base |
| Action (deep lime) | `#4D7C0F` with label `#FFFFFF` | The one main button per screen | 5.0:1 |
| Success | `#15803D` | Confirmed, paid | 5.0:1 on white |
| Waiting | `#92400E` | Invited, pay at venue | 7.1:1 on white |
| Error | `#B42318` | Problems only | 6.6:1 on white |
| Home kit | `#2F6BDF` | Pitch illustration only | graphic |

## Rules that come with this palette

- **One action colour.** Lime is for the main button on each screen and nothing else.
- **Lime and success are close.** Volt and the success green sit near each other in brightness (1.3:1). So the confirmed state never relies on colour alone:
  - **Confirmed** shows a checkered football motif rolling into the button. The tick appears in the middle only after the roll finishes, and the word "Confirmed" is shown with it.
  - The **tick uses the button's label colour**: `#0B1220` on the dark-mode volt button, `#FFFFFF` on the light-mode deep lime button. Not green. A green tick on lime would fail contrast.
  - The motion is decorative. Under reduced-motion settings, show the tick and word with no roll.
  - The motif is a shape and a word, so it also works for colour-blind users (Lecture 9).
- **Success, waiting and error** keep their own colours and always carry an icon and a word.
- **Text on the action button** is always `#0B1220` in dark mode and `#FFFFFF` in light mode. Never switch these.

## Preview files

- `notes/palette-dark-light.html`: Option A, dark and light.
- `notes/palette-action-options.html`: lime and electric blue, each in dark and light.
- `notes/palette-preview.html`: the original three options.
