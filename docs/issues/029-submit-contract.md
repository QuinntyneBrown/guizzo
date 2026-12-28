# 029 — Match the Tutti submission contract

**Status:** Completed · **Type:** Slice · **Journey:** J05 · **Effort:** 1 day

## Goal

Verify authenticated local fixture submission and preserve the returned job identity and status.

## Requirements

- [L2-036](../specs/L2.md)
- [L2-037](../specs/L2.md)
- [L2-038](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/execution/approve-dispatch/README.md)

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
The original double returned id instead of jobId. The corrected fixture first failed the job identity assertion. The API now retains jobId and queued status, checks a test-only bearer and reports the client identity on demand. A real TLS connection remains unverified.

The oversized-preview test also failed first. Bounds now apply to the final title, prompt and UTF-8 bytes. A synthetic HTTPS server verified the trusted local CA path. Real Tutti and invalid certificate permutations remain unverified.

Completed on the rebuilt screens (031), covered in `tests/browser/specs/dispatch.spec.mjs`.
