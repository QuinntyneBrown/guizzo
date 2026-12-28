# 016 — Prove replay and settlement locally

**Status:** Completed · **Type:** Slice · **Journey:** J05 · **Effort:** 1 day

## Goal

Prove replay and settlement locally on this machine only.

## Requirements

- [L2-035](../specs/L2.md)
- [L2-038](../specs/L2.md)
- [L2-039](../specs/L2.md)
- [L2-070](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/execution/recover-dispatch/README.md)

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

3–5 N/A — local test infrastructure. Remote delivery excluded by local-only instruction.
The missing confirmation control failed first. The local HTTP fixture observed a single job after replay and restart. Duplicate results settled once. Results and usage are synthetic. No live transport, credentials or provider dispatch were tested.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/follow.spec.mjs` and `dispatch.spec.mjs`.
