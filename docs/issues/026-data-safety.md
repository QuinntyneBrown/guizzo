# 026 — Protect local data on input and upgrade

**Status:** Completed · **Type:** Slice · **Journey:** J20 · **Effort:** 1 day

## Goal

Reject incompatible storage versions and invalid inputs without losing saved work.

## Requirements

- [L2-053](../specs/L2.md)
- [L2-054](../specs/L2.md)
- [L2-055](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/workspace/start-guizzo/README.md)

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

3–5 N/A — API and storage only. Remote delivery excluded.
Newer-schema and unexpected-property cases failed first. The focused suite passed migration, rollback and refusal, safe display, repository input and same-origin asset checks. Full input coverage remains open.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/storage.spec.mjs` and `safety.spec.mjs`. A clean computer stays unverified.
