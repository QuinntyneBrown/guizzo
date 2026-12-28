# 032 — Connect Tutti safely and keep its token secret

**Status:** Completed · **Type:** Slice · **Journey:** J21 · **Effort:** 1 day

## Goal

Verify the connection settings, TLS validation and token handling against a fake Tutti.

## Requirements

- [L2-036](../specs/L2.md) — Tutti connection
- [L2-052](../specs/L2.md) — Secrets

## Design

- [Detailed design](../detailed-designs/execution/connect-tutti/README.md)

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

Covered in `tests/browser/specs/connection.spec.mjs`. All criteria passed on first run, built with the foundation (031). The
TLS tests use throwaway authorities and certificates made by OpenSSL for each run. A real Tutti stays unverified.
