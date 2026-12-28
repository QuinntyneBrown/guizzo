# 018 — Review local outcomes and commitments

**Status:** Completed · **Type:** Slice · **Journey:** J12 · **Effort:** 1 day

## Goal

Review local outcomes and commitments on this machine only.

## Requirements

- [L2-049](../specs/L2.md)
- [L2-050](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/review/review-week/README.md)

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
Review week initially failed at the missing action. The browser now verifies a saved Now commitment without approval. Historical reports and accuracy remain incomplete.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/review.spec.mjs`. Two gaps failed first: drift did not name the unaligned work or the period with none.
