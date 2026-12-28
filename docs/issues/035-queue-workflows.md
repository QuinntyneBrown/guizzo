# 035 — Run a rolling queue and start saved workflows

**Status:** Completed · **Type:** Slice · **Journey:** J17 · **Effort:** 1 day

## Goal

Send preapproved work inside explicit limits, and start an allowed workflow by hand with its unknowns stated.

## Requirements

- [L2-032](../specs/L2.md) — Rolling queue
- [L2-043](../specs/L2.md) — Saved workflows

## Design

- [Detailed design](../detailed-designs/execution/run-queue/README.md)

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

Covered in `tests/browser/specs/queue.spec.mjs` against the fake Tutti. All criteria passed on first run.
