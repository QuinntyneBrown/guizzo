# 010 — Build HTML mocks from the designs

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

The builder can click through every designed screen and state of Guizzo as static
HTML, from disk, on a phone, tablet or desktop, in light and dark, with a
keyboard.

## Requirements

This is milestone M5 of [001](001-guizzo.md). It mocks the
[designs](../designs.md) and implements no requirement. Acceptance criteria:

1. Every screen and state listed in [designs.md](../designs.md) has a mock under
   `docs/mocks/`, listed in its manifest and reachable from its index.
2. Each mock is self-contained: brand assets, design tokens and fonts come from
   the repository, and nothing is fetched from the network.
3. A coverage matrix maps every journey J01–J25 to mocks.
4. At 360, 768 and 1280 px in light and dark there is no horizontal page scroll,
   and automated accessibility checks report nothing.
5. Navigation, state changes and dialogs work with a keyboard: focus moves into
   a dialog, stays there, Escape closes it and focus returns.
6. Desktop and phone renderings match the Magic Patterns previews.

## Design

[Design index](../designs.md) and [brand guide](../brand.md).

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no requirement changes
- [x] 2. N/A — no journey changes; completion stays 0% because nothing is built
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. N/A — the extracted design system is milestone M6
- [x] 6. N/A — no code to design; the mocks are static documents
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

- Depends on [009 — Design the brand and every interface](009-brand-and-interface-design.md).
- The mocks, their open questions, the gaps filled beyond the design and the
  journey matrix are in [mocks/README.md](../mocks/README.md).
- Red on 2026-12-27, before any mock existed: five of the seven tests in
  `tests/mocks.test.mjs` failed (the other two had nothing to check), and all 24
  tests in `tests/browser/specs/mocks.spec.mjs` failed.
- A run that scanned all 245 mocks at every width and theme found no sideways
  scroll and no axe findings. `npm test` scans every screen at every width and
  theme with a sample of states; set `MOCKS_FULL=1` to scan all of them.
- The previews were compared with the mocks for a sample of screens at desktop
  and phone width, not for every state. Differences left are text rendering and
  date-field formatting.
- Busy and invalid dialog states that the design does not draw follow its
  patterns and need the owner's review.
- Not tested: screen readers, touch devices, 200% text, 320 px and browsers other
  than Chromium.
