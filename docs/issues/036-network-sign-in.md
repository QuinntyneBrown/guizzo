# 036 — Protect network access with a passphrase and HTTPS

**Status:** Completed · **Type:** Slice · **Journey:** J22 · **Effort:** 1 day

## Goal

Keep Guizzo on this computer unless the owner turns on HTTPS access with a passphrase.

## Requirements

- [L2-051](../specs/L2.md) — Network exposure and owner sign-in

## Design

- [Detailed design](../detailed-designs/workspace/sign-in/README.md)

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

Covered in `tests/browser/specs/network.spec.mjs`. All criteria passed on first run. A second physical device stays unverified.
