# 037 — Meet the limits, wording and build checks

**Status:** Completed · **Type:** Slice · **Journey:** J23 · **Effort:** 1 day

## Goal

Answer quickly at the assumed data volume, keep long lists paged, never call usage progress, and fail the checks on inline markup.

## Requirements

- [L2-062](../specs/L2.md) — Performance
- [L2-063](../specs/L2.md) — Honest wording
- [L2-067](../specs/L2.md) — Application structure

## Design

- [Detailed design](../detailed-designs/workspace/adapt-workspace/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated — N/A, behaviour is as specified
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI) — the only new control is the existing small button
- [x] 4. HTML mocks match the design (UI) — paging follows the plan/paged mock
- [x] 5. Design system updated (UI) — N/A, no component changed
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Long lists show 100 at a time with a Show more button. The timings were measured on the development computer only; see [verification gaps](../verification-gaps.md).
