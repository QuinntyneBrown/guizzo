# 006 — Root README

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

A newcomer can tell what Guizzo is for, what works today and what is planned, and
can set up the checkout, test it and contribute from the root README.

## Requirements

This is documentation for the work tracked under [001](001-guizzo.md), not a
product requirement. Acceptance criteria:

- `README.md` has sections for status, prerequisites, setup, local development,
  testing, documentation and contributing, and `npm test` fails without them.
- It states the purpose and marks planned features apart from working ones.
- It gives the Issues Viewer and root check commands, each run as written.
- It says the app quick start does not exist yet.

## Design

N/A — the README and its required headings in `scripts/docs-integrity.mjs`.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no product behaviour; criteria are recorded above
- [x] 2. N/A — no user journey
- [x] 3. N/A — no UI
- [x] 4. N/A — no UI
- [x] 5. N/A — no UI
- [x] 6. N/A — documentation only
- [x] 7. Test written and failing, then passing; `npm test` green
- [x] 8. Issue index updated; pushed to `main`

## Notes

- Depends on [004 — Issues Viewer](004-issues-viewer.md).
- The app quick start is added after the app is implemented (milestone M13 of
  [001](001-guizzo.md)).
- Red evidence: `npm test` failed with `README.md: must contain` for the missing
  headings.
- Commands were run on Windows in Git Bash and PowerShell, on Node.js 22 and 24.
  macOS and Linux were not tried; Playwright may need extra system libraries on
  Linux.
