# Verification gaps

What the tests have not exercised for each requirement (L2-073). "Done" means the
acceptance criteria pass in automated tests against fixtures, not that the
behaviour was seen against live services.

## Common gaps

- Browser tests run in Chromium on Windows only.
- No real Tutti job was queued, no provider was called and no model was
  downloaded.
- The Tutti contracts were compared in source up to 0.1.258, with 0.1.257
  installed. No authenticated request was made at any version; see
  [integration contracts](integration-contracts.md).

## By requirement

| Requirement | Not exercised live |
| --- | --- |
| L2-001 — Goal lifecycle | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-002 — Check-ins and goal progress | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-003 — Roadmap structure and inbox | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-004 — Work item facts and approval state | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-005 — Dependencies and cycles | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-006 — Planning views | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-007 — Next action first | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-008 — Explanation of a suggestion | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-009 — Owner overrides | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-010 — Recalculation | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-011 — Providers and accounts | Real provider accounts, billing and reset times: every figure is test data. |
| L2-012 — Windows, units and overlap | Real provider accounts, billing and reset times: every figure is test data. |
| L2-013 — Authoritative sources | Real provider accounts, billing and reset times: every figure is test data. |
| L2-014 — Manual budgets and calibration | Real provider accounts, billing and reset times: every figure is test data. |
| L2-015 — Freshness and unknown data | Real provider accounts, billing and reset times: every figure is test data. |
| L2-016 — Resets, including during execution | Real provider accounts, billing and reset times: every figure is test data. |
| L2-017 — Provider capability boundaries | Real provider accounts, billing and reset times: every figure is test data. |
| L2-018 — Settling usage from runs | Real provider accounts, billing and reset times: every figure is test data. |
| L2-019 — Capacity view and forecast | Real provider accounts, billing and reset times: every figure is test data. |
| L2-020 — Hard constraints | Real provider accounts, billing and reset times: every figure is test data. |
| L2-021 — Fitting overlapping windows | Real provider accounts, billing and reset times: every figure is test data. |
| L2-022 — Deterministic ranking | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-023 — Gap filling without filler | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-024 — Editable plan, what-if and slip | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-025 — No valid fit | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-026 — Goal alignment metric | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-027 — Drift | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-028 — Capacity efficiency metric | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-029 — Separate measures | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-030 — Manual approval by default | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-031 — Dispatch preview | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-032 — Rolling queue | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-033 — Stop, cancel and retry | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-034 — Providers and substitution | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. Real substitution by a provider was never seen. |
| L2-035 — Evidence and closing work | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-036 — Tutti connection | A real Tutti certificate authority, token and endpoints; TLS was tested with throwaway certificates. |
| L2-037 — Job request | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-038 — Idempotent dispatch and lookup | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-039 — Tutti error handling | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-040 — Following and reconciling jobs | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-041 — Cancellation outcomes | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-042 — Waiting and unavailable workers | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-043 — Saved workflows | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-044 — Audit trail | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-045 — Model support and download | The real Prompt API and Gemini Nano: download, availability and output come from a fake. |
| L2-046 — Assistance tasks and context | The real Prompt API and Gemini Nano: download, availability and output come from a fake. |
| L2-047 — Proposals and editable diffs | The real Prompt API and Gemini Nano: download, availability and output come from a fake. |
| L2-048 — Model has no authority | The real Prompt API and Gemini Nano: download, availability and output come from a fake. |
| L2-049 — Weekly review contents | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-050 — Outcomes, accuracy and commitments | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-051 — Network exposure and owner sign-in | A second physical device over a real network, and its browser's certificate trust. |
| L2-052 — Secrets | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-053 — Input and output safety | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-054 — Data stays local | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-055 — Durable storage and migrations | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-056 — Restart-safe planner | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-057 — Error, empty and loading states | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-058 — Conflicting edits | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-059 — Time handling | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-060 — Responsive layout and touch | Physical phones and tablets; touch is emulated. |
| L2-061 — Identity and themes | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-062 — Performance | Slower computers: the targets were measured only on the development computer. |
| L2-063 — Honest wording | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-064 — WCAG 2.2 AA and keyboard | Screen readers and other assistive technology; checks are automated. |
| L2-065 — Accessible status, forms and data | Screen readers and other assistive technology; checks are automated. |
| L2-066 — Reduced motion | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-067 — Application structure | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-068 — Quick start and first run | A clean computer: the quick start was followed only on the development computer. |
| L2-069 — Safe, controllable tests | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-070 — Proof: the twelve-request example | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-071 — Proof: adverse scenarios | An authenticated Tutti: its real answers, job states, usage and workflows are only fixtures. |
| L2-072 — Proof: interface matrix | None beyond the common gaps below: the behaviour is local and runs as tested. |
| L2-073 — Recorded verification gaps | None beyond the common gaps below: the behaviour is local and runs as tested. |
