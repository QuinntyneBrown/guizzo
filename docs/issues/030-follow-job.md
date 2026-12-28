# 030 — Follow a manually confirmed local job

**Status:** Completed · **Type:** Slice · **Journey:** J06 · **Effort:** 1 day

## Goal

Follow one owner-confirmed local job and inspect the actual agent and evidence.

## Requirements

- [L2-030](../specs/L2.md)
- [L2-035](../specs/L2.md)
- [L2-040](../specs/L2.md)
- [L2-042](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/execution/follow-job/README.md)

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

The missing refresh action failed first. The passing browser test reads a synthetic result as text and confirms that evidence acceptance leaves progress unknown. A separate temporary HTTPS fixture verified the opt-in path, a changed preview refused before send, one request on replay, job lookup and settlement. No real credentials, live service, agent work or provider billing was exercised. Automatic reconciliation, streaming, cancellation and per-check artifact review remain open.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/follow.spec.mjs` and `dispatch.spec.mjs`.
