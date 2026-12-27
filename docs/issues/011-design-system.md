# 011 — Extract the design system

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

The builder and whoever implements Guizzo can look up every token, component,
state and pattern the mocks use, in light and dark, and lift the CSS and
`tokens.json` straight into the app.

## Requirements

This is milestone M6 of [001](001-guizzo.md). It documents the
[mocks](../mocks/README.md) and implements no requirement. Acceptance criteria:

1. `docs/design-system/` holds one source of truth for tokens with light and
   dark themes, a DTCG `tokens.json` generated from it and a contrast pair list
   that passes WCAG 2.2 AA in both themes. Brand colours are unchanged.
2. The mocks take their tokens and component styles from the design system and
   look the same as before.
3. An index, a README, twelve foundation pages, a page per component with its
   states and responsive behaviour, and pattern pages pass the skill's
   `check_design_system.py` and `check_contrast.py`.
4. Every page has no horizontal page scroll and no automated WCAG 2.2 AA finding
   at 360 and 1280 px in light and dark, and works with a keyboard.

## Design

[Brand guide](../brand.md) and [design index](../designs.md).

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no requirement changes
- [x] 2. N/A — no journey changes; completion stays 0% because nothing is built
- [x] 3. N/A — no screen changes; the design is the input
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. N/A — no code to design; the design system is static documentation and CSS
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

- Depends on [010 — Build HTML mocks from the designs](010-html-mocks.md).
- Red on 2026-12-27, before the design system existed: seven of the eight tests
  in `tests/design-system.test.mjs` failed (the class coverage guard passed).
- The mocks now read the design system's tokens and component styles. Across 246
  mock documents at 360, 800 and 1280 px in light and dark, computed styles and
  element geometry matched the previous revision, apart from the mocks' index,
  which takes the system's scale, and invisible differences in equivalent values.
- Red for the documentation pages: three "design system site" tests failed
  before the pages existed. A later browser test for blank examples, clipped
  panels and hidden anatomy markers failed on the top bar, side rail, bottom bar
  and skip link before their examples were fixed.
- Green on 2026-12-27: `check_design_system.py` 0 errors and 0 warnings across
  66 pages, `check_contrast.py` 108 pairs passed, and `npm test` passed. Nine
  pages were also inspected by eye from screenshots at 360 and 1280 px in light
  and dark, with side rail, top bar and skip link added after their fixes.
- Not verified, and recorded in the
  [design system README](../design-system/README.md): screen reader, touch
  device, 200% text, 320 px, forced colours and non-Chromium browsers. Disabled
  fields, the reserve meter segment and the components added beyond the mocks
  await the owner's decision.
