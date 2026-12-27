# 013 — Run local acceptance workflow

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Run local acceptance workflow on this machine only.

## Requirements

- [L2-069](../specs/L2.md)
- [L2-070](../specs/L2.md)
- [L2-071](../specs/L2.md)
- [L2-072](../specs/L2.md)
- [L2-073](../specs/L2.md)

## Design

- [Detailed design](../detailed-designs/verification/prove-core-loop/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Local evidence recorded. Push and remote verification N/A — user requested local-only delivery.

## Notes

3–5 N/A — local test infrastructure. Remote delivery excluded by local-only instruction.

The initial guard failed without an evidence collector. The workflow now rejects skipped proof and unexpected failures. It recorded red and green phases for offline save, conflicts, provider limits and viewport navigation. The root regression run passed before later slices. The completion gate correctly reported outstanding criteria.
A regression failed because changing an assertion under the same title went undetected. Both phases now fingerprint the browser suite and configuration. Pre-existing phase records without a fingerprint require a fresh red phase for a new green run.
