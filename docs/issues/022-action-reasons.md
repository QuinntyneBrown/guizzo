# 022 — Explain rankings and blocked work

**Status:** Completed · **Type:** Slice · **Journey:** J04 · **Effort:** 1 day

## Goal

Explain rankings and blocked work on this machine only.

## Requirements

- [L2-007](../specs/L2.md)
- [L2-008](../specs/L2.md)
- [L2-010](../specs/L2.md)
- [L2-023](../specs/L2.md)
- [L2-025](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/planning/explain-next-action/README.md)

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
The empty-state test failed before the next-action heading was added. It now verifies creation guidance, priority, earliest reset and a request for missing allowances. Alternative comparisons and milestone links remain incomplete.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/planner.spec.mjs`. L2-008#1 and #2 failed first: a missing milestone did
not read "unknown" and alternatives named the wrong deciding rule. The other criteria passed on first run, built with the foundation.
