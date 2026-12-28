# 034 — Stop, cancel, retry and trace dispatches

**Status:** Completed · **Type:** Slice · **Journey:** J09 · **Effort:** 1 day

## Goal

Halt new sends, cancel one job, approve a retry and read each dispatch's history.

## Requirements

- [L2-033](../specs/L2.md) — Stop, cancel and retry
- [L2-041](../specs/L2.md) — Cancellation outcomes
- [L2-044](../specs/L2.md) — Audit trail

## Design

- [Detailed design](../detailed-designs/execution/control-jobs/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated — N/A, behaviour is as specified
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI) — N/A, this slice changed no screen
- [x] 4. HTML mocks match the design (UI) — N/A, no mock changed
- [x] 5. Design system updated (UI) — N/A, no component changed
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Covered in `tests/browser/specs/control.spec.mjs`. One gap failed first: refusals that left a dispatch pending (401, 403, 421, 429)
were not written to the audit trail (L2-044). The other criteria passed on first run.
