# 007 — Product requirements

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

The builder and later steps have numbered, testable requirements for everything
in the product brief, limited to what the integration contracts support.

## Requirements

This is milestone M2 of [001](001-guizzo.md). It creates
[L1](../specs/L1.md) and [L2](../specs/L2.md). Acceptance criteria:

- Every L2 traces to one L1, every L1 has an L2, and each L2 has
  Given/when/then criteria and an implementation status.
- [The coverage map](../specs/coverage.md) leaves no part of the
  [brief](../project-brief.md) unmapped.
- Every integration contract test case, CT-01 to CT-16, is cited.
- Choices the inputs leave open are recorded as assumptions.

## Design

N/A — documents and one dependency-free test, `tests/requirements.test.mjs`.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. L1/L2 requirements added
- [x] 2. N/A — journeys are milestone M3
- [x] 3. N/A — no UI
- [x] 4. N/A — no UI
- [x] 5. N/A — no UI
- [x] 6. N/A — documentation only
- [x] 7. Tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, issue and epic updated; pushed to `main`

## Notes

- Depends on [005 — Integration contracts](005-integration-contracts.md).
- Red evidence: the checks in `tests/requirements.test.mjs` failed while
  `docs/specs/` did not exist.
- Gap: the checks prove structure and that each brief clause is mapped. Whether
  the mapped requirement says enough is a judgement nobody else has reviewed.
- The owner has not reviewed the [assumptions](../specs/L1.md#assumptions); the
  job ran unattended.
- Every requirement is `Not started`; no product behaviour exists.
