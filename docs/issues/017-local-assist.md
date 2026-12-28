# 017 — Draft with browser assistance

**Status:** Completed · **Type:** Slice · **Journey:** J18 · **Effort:** 1 day

## Goal

Draft with browser assistance on this machine only.

## Requirements

- [L2-045](../specs/L2.md)
- [L2-046](../specs/L2.md)
- [L2-047](../specs/L2.md)
- [L2-048](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/assistance/apply-proposal/README.md)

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

Uses the existing design, mock and token catalogue. Remote delivery excluded by local-only instruction.
Check model was missing on the first run. The fake model now verifies refused authority fields, text application and undo. Real download, device support and inference remain unverified.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/assist.spec.mjs`. One defect failed first: the screen cleared the reason the model was unavailable. Real Gemini Nano stays unverified.
