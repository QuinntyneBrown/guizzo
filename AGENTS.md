# Guizzo

Guizzo helps a single builder decide what to build next, which long-term goal it
moves, and which AI subscription can do it before reset.

- Product brief: [docs/project-brief.md](docs/project-brief.md)
- Product epic: [docs/issues/001-guizzo.md](docs/issues/001-guizzo.md)
- Definition of done: [docs/definition-of-done.md](docs/definition-of-done.md)
- Repository: `QuinntyneBrown/guizzo` (private). Do not change its visibility.

This file and the definition of done take precedence over the bundled skills.

## Issue tracking

- Every change has a numbered Markdown issue in `docs/issues/`, created from
  `docs/issues/TEMPLATE.md` and listed in `docs/issues/README.md`. Do not use
  GitHub Issues.
- Browse them with `npm run issues`; see
  [docs/issues/README.md](docs/issues/README.md).

## Delivery

- Work on `main`. No branches or pull requests, and never force-push.
- Commit messages start with the issue number: `NNN: <title>`.
- Run `npm test` on the exact revision before every push, and again after
  integrating remote changes. Never weaken a check to make it pass.
- Do not deploy publicly, buy services or use real owner work as test data.
  Never commit credentials.

## Order of work

Requirements (`docs/specs/L1.md`, `L2.md`), journeys (`docs/journeys.md`),
Magic Patterns design, HTML mocks (`docs/mocks/`), design system
(`docs/design-system/`), detailed designs (`docs/detailed-designs/`), then ATDD.

## Engineering rules

- Angular front end, ASP.NET Core (.NET) API, relational storage with
  migrations, restart-safe background planner.
- Each Angular component has separate `.ts`, `.html` and `.scss` files, BEM
  class names and design tokens. No inline templates or styles, and no utility
  CSS frameworks.
- ATDD in thin slices: record the criterion, watch a test fail for the expected
  reason, make it pass, refactor, run regressions.
- Browser journeys use Playwright with page objects.
- `npm test` is the single root check. Add each new build and test suite to it
  in the change that introduces the code.
- Record unverified behaviour as a gap. Missing data is unknown, never assumed.

## Skills

Project skills are in `.agents/skills/` (Claude Code: `.claude/skills/`). Some
text in them was written for Tutti. In this repository:

- The Magic Patterns design is Guizzo's own project with an original
  Italian-inspired identity, not "Tutti Peer Network Branding".
- There is no `VERSION` file, version hook or redeploy hook.
- The Issues Viewer is installed in `tools/issues-viewer/`. It differs from the
  skill's bundled copy; do not overwrite it.
