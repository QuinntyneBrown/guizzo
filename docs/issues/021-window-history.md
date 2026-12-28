# 021 — Track allowance history and freshness

**Status:** Completed · **Type:** Slice · **Journey:** J03 · **Effort:** 1 day

## Goal

Track allowance history and freshness on this machine only.

## Requirements

- [L2-011](../specs/L2.md)
- [L2-012](../specs/L2.md)
- [L2-013](../specs/L2.md)
- [L2-014](../specs/L2.md)
- [L2-015](../specs/L2.md)
- [L2-016](../specs/L2.md)
- [L2-019](../specs/L2.md)
- [L2-059](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/capacity/record-allowances/README.md)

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
Missing history and stale old balances failed first. Focused tests now verify corrections, unknown after expiry, renewal, a reset during a job and original-period settlement. Request estimates remain unconfirmed. Other units, correction of settlements and live usage remain gaps.

Completed on the rebuilt screens (031), covering L2-011 to L2-017, L2-019 and L2-059 in `tests/browser/specs/allowance.spec.mjs`.
L2-014#3 and L2-019#4 failed first: a calibrated figure did not link its calibration (new `Usage.CalibrationId` migration) and past periods
omitted the allowance. The other criteria passed on first run, built with the foundation.
