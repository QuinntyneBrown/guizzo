# Guizzo brand

*Guizzo* is a quick dart or flicker, as of a fish turning. The product finds the
one quick move worth making now, so the mark is a fish mid-flick and everything
around it stays calm.

The brand is original to Guizzo. [Issue 009](issues/009-brand-and-interface-design.md)
records the work and [designs.md](designs.md) indexes the screens.

## Marks

| Asset | Use |
| --- | --- |
| [Mark](assets/guizzo-mark.svg) | App icon, favicon, compact header |
| [Wordmark](assets/guizzo-wordmark.svg) | Inherits `currentColor` |
| [Logo, light surfaces](assets/logo-light.svg) | Mark and wordmark |
| [Logo, dark surfaces](assets/logo-dark.svg) | Mark and wordmark |

The wordmark is drawn as rounded strokes, so it needs no font. The dot of the *i*
is a small fish. Keep clear space of half the mark's height around the logo. Use
the mark alone below 120 px wide, and never below 24 px. Do not recolour,
outline, rotate or add effects.

## Colour

Values are in [tokens.json](assets/tokens.json); `npm test` checks the text,
control and focus pairs against WCAG 2.2 AA.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#EDF4F6` | `#0C1833` | Page |
| `surface` | `#FFFFFF` | `#132347` | Planning panels |
| `sunken` | `#E3EDF1` | `#0F1E3E` | Tracks, wells, navigation |
| `ink` | `#12234A` | `#EFF4FF` | Text |
| `muted` | `#43536F` | `#AFBEDC` | Secondary text |
| `line` | `#C5D5DD` | `#2B4070` | Decorative dividers only |
| `control` | `#61758F` | `#7D92BF` | Borders of inputs and buttons |
| `primary` | `#1C43BF` | `#9AB6FF` | Primary action, links, current page |
| `onPrimary` | `#FFFFFF` | `#0C1833` | Text on `primary` |
| `focus` | `#B8341F` | `#FFD84A` | 3 px focus ring, 2 px offset |
| `flash` | `#FF6A55` | `#FF7F6C` | The fish; decoration, never text |
| `highlight` | `#FFD84A` | `#FFD84A` | The deciding reason, one per view |
| `onHighlight` | `#12234A` | `#12234A` | Text on `highlight` |
| `success` | `#0B6446` | `#6BD9AE` | Confirmed states, with words |
| `warning` | `#7A4B00` | `#F6C255` | Estimated, stale, waiting, with words |
| `danger` | `#AD1F17` | `#FFA198` | Failures and destructive actions, with words |

## Type

| Role | Face | Sizes |
| --- | --- | --- |
| Headings | Bricolage Grotesque 700 | 2 rem next action, 1.5 rem page |
| Interface and body | Atkinson Hyperlegible Next 400 and 700 | 1 rem, never below 0.875 rem |

Both are under the SIL Open Font License. The app must bundle them: it fetches no
third-party font (L2-054). Figures that are compared use tabular numerals.

## Layout and shape

Spacing steps are 4, 8, 12, 16, 24, 32 and 48 px. Controls have a 10 px radius,
panels 16 px, status pills are fully round. Panels are flat: no drop shadows
except on dialogs. Below 720 px there is one column and a bottom bar; from
720 px a side rail; from 1100 px capacity sits beside the work.

## Components

| Component | States and behaviour |
| --- | --- |
| Button | primary, secondary, destructive, quiet, small; default, focus, disabled, busy |
| Status pill | neutral, running, success, warning, danger; always with words |
| Field and checkbox | default, hint, invalid with message, focus |
| Message | information, success, warning, error |
| Dialog | bottom sheet on phones, centred from 720 px; focus moves in and returns |
| Panel, list, rule ladder | the deciding rule is highlighted and says "This decides" |
| Tide (allowance window) | current, estimated, stale, unknown; used, held, available, reserve in words |
| Navigation | bottom bar with More on phones, side rail from 720 px |
| Plan | board (stacks on phones) and compact list, with move up and down |
| Empty, loading, offline | explanation and first action; placeholders; retry with a reference |

## Playful in one place, calm everywhere else

- The fish marks brand moments: header, first run, empty states, and the one
  next action.
- Planning surfaces are quiet rows with words for every state. Colour never
  carries meaning alone.
- One brand motion: the fish flicks beside the next action. Loading
  placeholders pulse. Reduced motion removes both.

## Voice

Plain, active and specific. Say what a button does ("Send to Tutti"), what went
wrong, whether anything could still be running and what to do. Missing figures
read "unknown", never 0. Jobs and tokens are never called progress.
