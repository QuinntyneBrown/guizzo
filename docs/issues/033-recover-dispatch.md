# 033 — Recover from outages, refusals and restarts without repeating work

**Status:** Completed · **Type:** Slice · **Journey:** J08 · **Effort:** 1 day

## Goal

Handle every Tutti error and interrupted send so that one approval gives at most one job.

## Requirements

- [L2-038](../specs/L2.md) — Idempotent dispatch and lookup
- [L2-039](../specs/L2.md) — Tutti error handling
- [L2-056](../specs/L2.md) — Restart-safe planner

## Design

- [Detailed design](../detailed-designs/execution/recover-dispatch/README.md)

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

Covered in `tests/browser/specs/dispatch.spec.mjs` against the fake Tutti. Two gaps failed first: a job waiting at its provider's
limit offered no approval route for another provider (L2-034), and failing job reads were not spaced out (L2-039). The other
criteria passed on first run. A real Tutti stays unverified.
