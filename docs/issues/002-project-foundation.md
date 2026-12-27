# 002 — Project foundation

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Later work starts from a saved brief, clear project rules, tracked issues and a
root test that catches broken documentation.

## Requirements

Product requirements start with milestone M2 of [001](001-guizzo.md). The
acceptance criteria for this slice are:

- `npm test` fails when a foundation document is missing, empty or lacks its
  required content.
- It fails on numbering gaps, malformed issue metadata, unindexed issues,
  completed issues with open items and broken relative links.
- It fails when a bundled skill has no matching `SKILL.md` frontmatter.
- It passes on this repository.

## Design

N/A — one dependency-free script, `scripts/docs-integrity.mjs`, reusing the
issue parser bundled with the `creating-issues-viewer` skill.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no product behaviour; criteria are recorded above
- [x] 2. N/A — no user journey
- [x] 3. N/A — no UI
- [x] 4. N/A — no UI
- [x] 5. N/A — no UI
- [x] 6. N/A — small developer tooling, described under Design
- [x] 7. Tests written and failing, then passing; `npm test` green
- [x] 8. Issue and epic statuses updated; pushed to `main`

## Notes

- Red evidence: the tests first failed because the checker did not exist, then
  the repository checks failed on the six missing or empty documents.
- Known gap: `angular-developer` differs between `.agents/skills/` and
  `.claude/skills/` in the starter. Both load; they were left unchanged.
- Skill checks cover frontmatter only, not the behaviour of skill scripts.
