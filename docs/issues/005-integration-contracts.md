# 005 — Integration contracts

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Requirements and designs rest on what Tutti and the browser really expose, so
Guizzo never promises a balance, reset or control that it cannot get.

## Requirements

Product requirements start with milestone M2 of [001](001-guizzo.md). The
acceptance criteria for this slice are:

- [`docs/integration-contracts.md`](../integration-contracts.md) records the
  Tutti revision read and the deployed version compared.
- It lists exactly the client routes, and covers permissions, jobs,
  idempotency, workflows, events, errors and cancellation.
- It says what Claude Code, Codex, Antigravity and Copilot each expose, and how
  manual, stale and unknown capacity and provider eligibility are handled.
- It covers the on-device model's availability, user activation and fallback.
- Its examples use fake values and only known fields, and contract tests are
  specified.

## Design

N/A — a reference document and one dependency-free test,
`tests/integration-contracts.test.mjs`.

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — no product behaviour yet; criteria are recorded above
- [x] 2. N/A — no user journey
- [x] 3. N/A — no UI
- [x] 4. N/A — no UI
- [x] 5. N/A — no UI
- [x] 6. N/A — documentation only
- [x] 7. Tests written and failing, then passing; `npm test` green
- [x] 8. Issue status updated; pushed to `main`

## Notes

- Red evidence: the content checks failed while the document did not exist.
- No token was read, no authenticated request was made and no job was sent. See
  the document's [gaps](../integration-contracts.md#gaps).
