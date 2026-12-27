# 020 — Override a recommendation

**Status:** Completed · **Type:** Slice · **Journey:** J10 · **Effort:** 1 day

## Goal

Pin, defer or decline work while preserving capacity limits on this machine only.

## Requirements

- [L2-009](../specs/L2.md)
- [L2-021](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/planning/override-suggestion/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Local evidence recorded. Push and remote verification N/A — user requested local-only delivery.

## Notes

Uses existing design, mock and token catalogue (009–011). Remote delivery excluded by local-only instruction.
The override endpoint was absent on the first run. The focused browser proof passed after implementation, including a clock advance, pin, decline, restore and two tasks competing for the same requests.
