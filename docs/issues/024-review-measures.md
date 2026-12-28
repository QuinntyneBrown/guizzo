# 024 — Separate alignment and capacity efficiency

**Status:** Completed · **Type:** Slice · **Journey:** J13 · **Effort:** 1 day

## Goal

Separate alignment and capacity efficiency on this machine only.

## Requirements

- [L2-026](../specs/L2.md)
- [L2-027](../specs/L2.md)
- [L2-028](../specs/L2.md)
- [L2-029](../specs/L2.md)
- [L2-049](../specs/L2.md)
- [L2-050](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/review/measure-alignment/README.md)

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
Weekly review originally had neither alignment nor efficiency. The browser now verifies that no accepted work stays distinct from zero, and 30 used out of 40 usable requests yields 75% efficiency. Historical utilization and failed job reporting remain gaps.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/review.spec.mjs`. Two gaps failed first: drift did not name the unaligned work or the period with none.
