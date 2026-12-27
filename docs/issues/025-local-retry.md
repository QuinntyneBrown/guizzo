# 025 — Preserve edits through connection failures

**Status:** Open · **Type:** Slice · **Journey:** J01 · **Effort:** 1 day

## Goal

Keep drafts during failed saves and compare stale edits.

## Requirements

- [L2-057](../specs/L2.md)
- [L2-058](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/workspace/save-edits/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [ ] 7. Acceptance tests written and failing, then passing; `npm test` green
- [ ] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Uses existing design, mock and token catalogue (009–011). Remote delivery excluded by local-only instruction.
The slice runner verified expected failures for missing Retry save and missing newer title, then passed both on the revised app. Tests cover a goal draft during an interrupted request and a conflicting revision. Other edit forms remain unverified.
