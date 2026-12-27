# 009 — Design the brand and every interface

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

The builder can review Guizzo's identity and every user-facing screen, dialog and
state before anything is built.

## Requirements

This is milestone M4 of [001](001-guizzo.md). It designs
[L2](../specs/L2.md) and [the journeys](../journeys.md) without implementing
them. Acceptance criteria:

- Guizzo has an original wordmark, logo and design system, with light and dark
  themes whose text, control and focus colours meet WCAG 2.2 AA.
- Every journey J01–J25 has designed screens and states in Guizzo's Magic
  Patterns project, at 360, 768 and 1280 px and in both themes.
- Empty, loading, error, success and keyboard focus states are designed.
- [designs.md](../designs.md) links each design directly and maps it to journeys
  and requirements, with gaps recorded.

## Design

[Brand guide](../brand.md) and [design index](../designs.md).

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no requirement changes
- [x] 2. N/A — no journey changes; completion stays 0% because nothing is built
- [x] 3. Magic Patterns design confirmed by preview; see [verification and gaps](../designs.md#verification)
- [x] 4. N/A — HTML mocks are milestone M5
- [x] 5. N/A — the extracted design system is milestone M6; this issue records the brand and tokens
- [x] 6. N/A — no code to design
- [x] 7. Tests written and failing, then passing; `npm test` green
- [x] 8. Issue and epic updated; requirement statuses unchanged; pushed to `main`

## Notes

- Depends on [008 — Rank user journeys by value](008-user-journeys.md).
- Red evidence: all seven checks in `tests/brand.test.mjs` failed before the
  assets, tokens and guide existed; all four checks in `tests/designs.test.mjs`
  failed before the design index existed.
- The design was built directly with the project tools. MagicOS, its own agent,
  was not used.
- The identity and screens await the owner's review.
- The template's leftover Bozza logos in `docs/assets/` are replaced.
