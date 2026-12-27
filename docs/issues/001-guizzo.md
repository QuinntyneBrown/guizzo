# 001 — Guizzo

**Status:** Open · **Type:** Epic · **Journey:** n/a

## Goal

A single builder can see what to build next, which long-term goal it moves and
which AI subscription can do it before reset, then approve and track that work
through Tutti.

## Intended product

A responsive web app: Angular front end, ASP.NET Core (.NET) API, relational
storage with migrations and a restart-safe background planner, running locally
alongside Tutti. It covers goals and roadmap, an explained next action,
subscription capacity for `claude`, `codex`, `agy` and `copilot`, deterministic
scheduling, approved dispatch, optional on-device Gemini Nano assistance and a
weekly review. See the [project brief](../project-brief.md) and the
[repository](https://github.com/QuinntyneBrown/guizzo).

## Software Development extension

This work extends the Software Development workflow. Its repository creation
step is done: the private `QuinntyneBrown/guizzo` was created from
`QuinntyneBrown/bozza`, original commit
`bc0f90aff666684ab23b2260cb5a13ff6c69f21d`. Do not create another repository.
The extension adds the product milestones below on `main`.

## Milestones

- [x] M1. Foundation: brief, guidance, definition of done, issues and `npm test`
  ([002](002-project-foundation.md))
- [x] M2. [L1](../specs/L1.md)/[L2](../specs/L2.md) requirements
  ([007](007-product-requirements.md))
- [x] M3. [User journeys](../journeys.md) ([008](008-user-journeys.md))
- [x] M4. [Magic Patterns design](../designs.md) (project from
  [003](003-magic-patterns-project.md), screens from
  [009](009-brand-and-interface-design.md))
- [x] M5. [HTML mocks](../mocks/README.md) ([010](010-html-mocks.md))
- [x] M6. [Design system](../design-system/README.md) ([011](011-design-system.md))
- [x] M7. [Detailed designs](../detailed-designs/README.md) ([012](012-detailed-designs.md))
- [ ] M8. Goals and roadmap, built by ATDD
- [ ] M9. Capacity tracking and deterministic planner
- [ ] M10. Approved dispatch through Tutti, with recovery
- [ ] M11. On-device model assistance
- [ ] M12. Weekly review
- [ ] M13. Proof: the brief's scenarios, accessibility, responsive and theme
  checks, quick start and recorded gaps

## Definition of done

The product conditions in the [definition of done](../definition-of-done.md) are
met and every child issue is completed.

## Notes

- File child slices for each milestone as it starts. The epic's effort is the
  sum of its slices and is not yet estimated.
- Application code and interface design were deliberately left for later steps.
