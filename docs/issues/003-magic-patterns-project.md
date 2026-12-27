# 003 — Magic Patterns project

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

The design step has one private Magic Patterns project for Guizzo, recorded in
[docs/designs.md](../designs.md).

## Requirements

This prepares milestone M4 of [001](001-guizzo.md). Acceptance criteria:

- A Magic Patterns project named exactly "Guizzo" holds the project brief.
- `docs/designs.md` records its stable URL and ID, and `npm test` fails without
  that URL.
- The connector resolves the recorded ID to that project with owner access.
- No screens are produced, and nothing is published or shared.

## Design

N/A — a project record and one required-file check in
`scripts/docs-integrity.mjs`.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no product behaviour; criteria are recorded above
- [x] 2. N/A — no user journey
- [x] 3. N/A — project only; screens wait for requirements and journeys
- [x] 4. N/A — no UI
- [x] 5. N/A — no UI
- [x] 6. N/A — no code design needed
- [x] 7. Test written and failing, then passing; `npm test` green
- [x] 8. Issue and epic notes updated; pushed to `main`

## Notes

- Red evidence: `npm test` failed with `docs/designs.md: missing`.
- Gaps in browser and sharing verification are listed in
  [docs/designs.md](../designs.md).
