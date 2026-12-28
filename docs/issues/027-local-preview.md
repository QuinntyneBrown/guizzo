# 027 — Preview exact fixture requests

**Status:** Completed · **Type:** Slice · **Journey:** J05 · **Effort:** 1 day

## Goal

Preview exact fixture requests on this machine only.

## Requirements

- [L2-030](../specs/L2.md)
- [L2-031](../specs/L2.md)
- [L2-034](../specs/L2.md)
- [L2-038](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/execution/approve-dispatch/README.md)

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
Missing preview failed first. Byte comparison, cancellation and manual confirmation passed on the loopback fixture only. No provider account enforcement, production connection or live send verified.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/dispatch.spec.mjs`.
