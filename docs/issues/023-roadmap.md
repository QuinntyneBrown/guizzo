# 023 — Organize linked roadmap work

**Status:** Completed · **Type:** Slice · **Journey:** J15 · **Effort:** 1 day

## Goal

Organize linked roadmap work on this machine only.

## Requirements

- [L2-003](../specs/L2.md)
- [L2-004](../specs/L2.md)
- [L2-005](../specs/L2.md)
- [L2-006](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/roadmap/organize-work/README.md)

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
The roadmap action was initially missing. After implementation, linked idea, cycle refusal and order persistence passed. Links use per-item fields. Independent milestone and feature management is still open.

Completed on the rebuilt screens (031). The tests in `tests/browser/specs/work.spec.mjs` cover L2-003, L2-004 and L2-006
and passed on first run: the foundation had already built the behaviour.
