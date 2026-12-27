# 008 — Rank user journeys by value

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

The builder can see every journey still to implement, in order of user value,
with its completion and effort.

## Requirements

This is milestone M3 of [001](001-guizzo.md). It creates
[the journeys table](../journeys.md) and
[its coverage map](../specs/journey-coverage.md). Acceptance criteria:

- The journeys file is a table only, with Name, Description, Completion % and
  Effort (days).
- Each row has a stable identifier and a description of at most 12 words.
- Every [L2](../specs/L2.md) is in a journey or named as cross-cutting.
- The goal-to-outcome loop ranks above administrative tasks.
- Completion reflects verified working behaviour.

## Design

N/A — documents and one dependency-free test, `tests/journeys.test.mjs`.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no requirement changes
- [x] 2. Journeys written
- [x] 3. N/A — no UI
- [x] 4. N/A — no UI
- [x] 5. N/A — no UI
- [x] 6. N/A — documentation only
- [x] 7. Tests written and failing, then passing; `npm test` green
- [x] 8. Journeys, issue and epic updated; pushed to `main`

## Notes

- Depends on [007 — Product requirements](007-product-requirements.md).
- Red evidence: the table-only and coverage checks in `tests/journeys.test.mjs`
  failed while `docs/journeys.md` did not exist.
- Ranking: J01 to J07 are the goal-to-outcome loop, J08 to J10 keep it safe and
  under the owner's control, J11 to J19 add to it and J20 to J25 are
  administration.
- J20 and J21 rank low by value but are needed early to run the product.
- Gap: the ranking and estimates are judgements the owner has not reviewed. The
  test checks format and coverage, not either judgement.
