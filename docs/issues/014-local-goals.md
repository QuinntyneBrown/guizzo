# 014 — Save goals and record progress

**Status:** Completed · **Type:** Slice · **Journey:** J01 · **Effort:** 1 day

## Goal

Save goals and record progress on this machine only.

## Requirements

- [L2-001](../specs/L2.md)
- [L2-002](../specs/L2.md)
- [L2-055](../specs/L2.md)
- [L2-058](../specs/L2.md)
- [L2-067](../specs/L2.md)
- [L2-068](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/roadmap/set-a-goal/README.md)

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

Uses existing design, mock and token catalogue (009–011). Remote delivery excluded by local-only instruction.
The first journey failed without the API. All three goal browser tests then passed including restart, invalid fields and both metric directions. Additional checks cover percentages below zero and above target.

Completed on the rebuilt screens (031). The goal journeys in `tests/browser/specs/guizzo.spec.mjs` pass there.
