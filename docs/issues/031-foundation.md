# 031 — Rebuild the foundation on the designed architecture

**Status:** Completed · **Type:** Slice · **Journey:** J01 · **Effort:** 8 days

## Goal

The owner uses the designed screens, backed by relational records, without losing
data from an earlier workspace. Later slices add their criteria on this base.

## Requirements

- [L2-055](../specs/L2.md) — upgrade without losing records
- [L2-067](../specs/L2.md) — separate component files and design tokens

## Design

- [Detailed designs](../detailed-designs/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated — N/A, behaviour is as already specified
- [x] 2. Journeys updated at start — N/A, no journey step is newly delivered; slices 1 to 15 record that
- [x] 3. Magic Patterns design confirmed (UI) — N/A, the confirmed design is unchanged
- [x] 4. HTML mocks match the design (UI) — N/A, mocks are unchanged
- [x] 5. Design system updated (UI) — N/A, the app uses the existing tokens and components
- [x] 6. Detailed design written — the existing designs are followed
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

- The API is split into `api/Features/<subsystem>/` with EF Core migrations.
  Schema versions 1 to 6 are imported on a copy of the database.
- The app has one folder per screen, with page objects in
  `tests/browser/pages/`.
- The earlier product tests keep their criteria and assertions, moved to the new
  screens and API. Where wording follows the mocks, the expected text changed:
  "Start with one goal" and "Your choice".
- The `GUIZZO_ENABLE_LOCAL_DISPATCH` and `GUIZZO_ALLOWED_*` switches are gone.
  Approval, the send preview and Stop dispatch control sending.
- Behaviour for later slices was written together with this base, ahead of its
  acceptance tests. Each slice must say so where a test passed on first run.
