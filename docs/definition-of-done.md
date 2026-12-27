# Definition of done

## Every issue

Complete the applicable steps in order. Mark a step that does not apply as
`N/A — <reason>` in the issue; never skip one silently.

1. **Requirements:** add or update L1/L2 in `docs/specs/`, each L2 with
   acceptance criteria and a status.
2. **Journeys:** update `docs/journeys.md` at the start, with effort and
   completion.
3. **Magic Patterns (UI):** every affected screen, dialog and state exists in
   Guizzo's Magic Patterns project. Specs decide behaviour, the design decides
   look.
4. **HTML mocks (UI):** every state, both themes, phone, tablet and desktop,
   matching the design.
5. **Design system (UI):** new or changed components and tokens are documented.
6. **Detailed design:** written in `docs/detailed-designs/` before code.
7. **ATDD:** acceptance tests from the L2 criteria fail first, then pass.
   `npm test` is green.
8. **Close:** update requirement statuses, journeys and the issue against
   evidence, then push to `main` and verify the remote commit.

UI work is also verified at 360, 768 and 1280+ px, with keyboard and touch,
against WCAG 2.2 AA, in both themes and with reduced motion.

## The product

Guizzo is done when:

- All seven parts of the core loop in the [brief](project-brief.md) work, from
  an empty start and from opt-in sample data, with a documented local quick
  start.
- Every scenario in the brief's Proof section passes with a controllable clock,
  Tutti contract fixtures and browser tests, including the 12-request example
  creating exactly one job on replay.
- Manual approval is the default, and no test enqueues a real Tutti job or
  incurs a charge.
- The app works with and without the on-device model.
- Requirements, journeys, designs and issue statuses match the evidence, and
  anything not verified live is recorded as a gap.
