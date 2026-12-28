# 015 — Plan work across allowance windows

**Status:** Completed · **Type:** Slice · **Journey:** J04 · **Effort:** 1 day

## Goal

Plan work across allowance windows on this machine only.

## Requirements

- [L2-003](../specs/L2.md)
- [L2-004](../specs/L2.md)
- [L2-005](../specs/L2.md)
- [L2-011](../specs/L2.md)
- [L2-012](../specs/L2.md)
- [L2-017](../specs/L2.md)
- [L2-071](../specs/L2.md)
- [L2-020](../specs/L2.md)
- [L2-021](../specs/L2.md)
- [L2-022](../specs/L2.md)
- [L2-056](../specs/L2.md)
- [L2-068](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/planning/rank-work/README.md)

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
Sample and goal-state tests initially failed at Load sample. All five product tests passed after the planner and sample were added. Current planning covers manual request windows and a single account per item.
The all-profile test failed on missing capability labels. It now verifies four profiles, overlapping limits, blocked dependencies and unknown capacity. Live reporting is unverified.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/planner.spec.mjs`. L2-008#1 and #2 failed first: a missing milestone did
not read "unknown" and alternatives named the wrong deciding rule. The other criteria passed on first run, built with the foundation.
