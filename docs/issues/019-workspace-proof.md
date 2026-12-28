# 019 — Verify the local workspace

**Status:** Completed · **Type:** Slice · **Journey:** J23 · **Effort:** 1 day

## Goal

Verify the local workspace on this machine only.

## Requirements

- [L2-060](../specs/L2.md)
- [L2-061](../specs/L2.md)
- [L2-064](../specs/L2.md)
- [L2-065](../specs/L2.md)
- [L2-066](../specs/L2.md)
- [L2-072](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/workspace/adapt-workspace/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Uses the existing design, mock and token catalogue. Remote delivery excluded by local-only instruction.
The sample passed keyboard, touch, overflow and automated axe checks across 360, 768 and 1280 px in both themes with reduced motion. This does not verify all screens, assistive technology or full WCAG conformance.
The brand and navigation case first failed on the missing mark. The next action now remains visible at both specified viewport heights, and the keyboard link reaches Goals. All ten focused workspace tests passed.

All screens and dialogs, not only the sample, now pass the width, touch, keyboard, theme, motion and axe checks. Screens were compared with their mocks at 360, 768 and 1280 px; the welcome and sign-in screens and some header buttons were brought into line. The earlier local-only instruction was replaced by the delivery rules in AGENTS.md. Assistive technology and physical touch devices stay unverified.
