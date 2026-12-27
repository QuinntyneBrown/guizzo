# 004 — Issues Viewer

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

The builder can browse epics and issues locally, see their status, completion and
dependencies, and open the documents they link to.

## Requirements

This is developer tooling for the work tracked under [001](001-guizzo.md), not a
product requirement. Acceptance criteria:

- `npm run issues` serves this repository's numbered issues on `127.0.0.1`.
- With no numbered issues the viewer says so, even when an index exists.
- An issue shows its status line, checklist and linked documents.
- A link to another issue opens it, and the reader can go back.
- Open, completed and epic issues can be told apart and filtered.
- Completion totals count slices and update when a file changes.
- The index is not tagged with values from its sample meta line.
- The page is styled as Guizzo, loads no missing files, fits 360, 768 and
  1280 px, opens an issue from the keyboard and passes automated WCAG A and AA
  checks in both themes.
- Opened from disk, the page reads a chosen `docs/` folder.

## Design

N/A — the server and page bundled with the `creating-issues-viewer` skill,
copied to `tools/issues-viewer/`. Changes to the copy:

- Its colour and type tokens are built into the page. The bundled page expects a
  design system that this repository does not have yet.
- Guizzo replaces the Tutti name and logo.
- "No issues yet." also shows when only unnumbered pages exist.
- Unnumbered pages have no status line metadata, in both parsers.

`scripts/docs-integrity.mjs` now reads issues with the same parser as the viewer.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — developer tooling; criteria are recorded above
- [x] 2. N/A — no product journey
- [x] 3. N/A — developer tool, not a Guizzo product screen
- [x] 4. N/A — developer tool, not a Guizzo product screen
- [x] 5. N/A — no product component or token
- [x] 6. N/A — reused tooling, described under Design
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Issue index and project guidance updated; pushed to `main`

## Notes

- Depends on [002 — Project foundation](002-project-foundation.md).
- Red evidence: tests failed first with no `tools/issues-viewer/server.mjs`.
  Against the unmodified bundled files, four then failed (empty state, title and
  both theme checks). The index tag test failed with `IndexOverviewJ011d`.
- Browser tests use temporary folders that are deleted after each test.
- Verified in Chromium only. Automated WCAG checks do not cover everything, and
  no screen reader or touch device was used.
- The bundled skill copies are unchanged, so they still have the Tutti styling
  and the index tag bug.
