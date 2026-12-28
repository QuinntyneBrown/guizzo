# 038 — Prove the suite and record what is unverified

**Status:** Completed · **Type:** Slice · **Journey:** J23 · **Effort:** 1 day

## Goal

Name every contract case in a test, keep the suite away from live services and record what only fixtures have shown.

## Requirements

- [L2-069](../specs/L2.md) — Safe, controllable tests
- [L2-073](../specs/L2.md) — Recorded verification gaps

## Design

- [Detailed design](../detailed-designs/verification/prove-core-loop/README.md)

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

See [verification gaps](../verification-gaps.md). No real Tutti job, provider call or model download was made.
