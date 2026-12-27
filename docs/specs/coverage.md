# Brief coverage

Each row quotes a part of the [product brief](../project-brief.md) and names the
[L2 requirements](L2.md) that cover it. `npm test` checks that every quote is in
the brief, that the rows leave none of the brief's text unmapped (headings aside)
and that every L2 appears here.

Constraints from other sources: L2-036, L2-037, L2-039, L2-041, L2-058, L2-063, L2-067

They come from the [integration contracts](../integration-contracts.md),
[project guidance](../../AGENTS.md) and the production-grade default of the
[requirements skill](../../.claude/skills/engineering-requirements/SKILL.md);
several also support rows below.

## Introduction

| Brief text | Requirements |
| --- | --- |
| `A little flash of forward motion.` | L2-061 |
| `Guizzo helps an individual builder answer “What should I build next, which long-term goal will it move, and which AI subscription can do it before reset?”` | L2-007, L2-008 |

## Product

| Brief text | Requirements |
| --- | --- |
| `Build a working responsive web app with Angular, an ASP.NET Core (.NET) API` | L2-060, L2-067 |
| `durable relational storage with migrations` | L2-055 |
| `a restart-safe background planner.` | L2-056 |
| `Optimize for a single owner running alongside Tutti.` | L2-051, L2-062, L2-068 |
| `Provide an easy local quick start, realistic opt-in sample data and an empty start.` | L2-068 |
| `Keep setup, planning and monitoring usable on phones, tablets and desktop.` | L2-060, L2-051 |
| `Give Guizzo an original Italian-inspired identity.` | L2-061 |
| `Prioritize a clear, usable work surface.` | L2-007, L2-061, L2-057 |

## Core loop: goals and roadmap

| Brief text | Requirements |
| --- | --- |
| `Set, edit, pause and archive long-term goals with priorities, target dates, outcome metrics, baselines, targets and check-ins.` | L2-001, L2-002 |
| `Link projects and repositories to milestones, candidate features and actionable work.` | L2-003 |
| `Capture unlinked ideas in an inbox.` | L2-003 |
| `Give each work item explicit goal contribution, value, effort, dependency, readiness, acceptance checks and owner approval.` | L2-004 |
| `Detect cycles.` | L2-005 |
| `Support planning by horizon (Now, Next, Later), date and goal, with filters, reordering and a compact mobile list.` | L2-006 |

## Core loop: next action

| Brief text | Requirements |
| --- | --- |
| `Put a concrete next action first.` | L2-007 |
| `Explain which goal and milestone it advances, why now, why that provider, when its allocation resets, expected usage, alternatives and what is blocked.` | L2-008 |
| `Let the owner change the ranking, defer work or decline a suggestion.` | L2-009 |
| `Recalculate after edits, resets, results and capacity changes.` | L2-010 |
| `Show drift and goal progress` | L2-027, L2-002 |
| `without equating tokens spent or completed jobs with real outcomes.` | L2-026, L2-029, L2-063 |

## Core loop: capacity

| Brief text | Requirements |
| --- | --- |
| `Track existing Claude Code (claude), OpenAI Codex (codex), Google Antigravity (agy) and GitHub Copilot (copilot) subscriptions through Tutti.` | L2-011, L2-017, L2-018 |
| `Support multiple accounts/plans and overlapping windows.` | L2-011, L2-012 |
| `Keep requests, credits, tokens, percentages, time and cost in their proper units.` | L2-012 |
| `Show availability, remaining, reserved, used, reset zone/time, history, forecast and projected unused capacity per window.` | L2-019, L2-059 |
| `Use verified integrations where available, plus manual updates, estimates and calibration.` | L2-013, L2-014 |
| `Label confidence, freshness and source.` | L2-013, L2-015 |
| `Missing telemetry is unknown.` | L2-015, L2-017 |
| `No scraping or raw provider credentials.` | L2-011, L2-052 |

## Core loop: planning

| Brief text | Requirements |
| --- | --- |
| `Use as much expiring included capacity as possible for valuable approved work.` | L2-022, L2-028 |
| `Enforce hard constraints first (active goal, dependencies, sign-off, allowed repo/ref and provider, reserves, window limits, concurrency, safety and cost).` | L2-020, L2-021 |
| `Optimize for goal priority, impact, deadlines, fit and unused allowance at risk of expiry.` | L2-022 |
| `Fit smaller high-value tasks into gaps, including eligible tests, docs and reviews tied to the same outcomes.` | L2-023 |
| `Provide a deterministic explanation, editable plan, what-if simulation and forecast of work that will slip.` | L2-008, L2-022, L2-024 |
| `Never manufacture filler, exceed caps, enable paid overages or route to an unapproved account.` | L2-020, L2-023 |
| `If no valid fit, explain why and ask for suitable work.` | L2-025 |
| `Support a 100% target of usable included capacity with configurable reserves.` | L2-012, L2-021, L2-028 |

## Core loop: approval and dispatch

| Brief text | Requirements |
| --- | --- |
| `Make manual approval the default.` | L2-030 |
| `Offer an opt-in rolling queue restricted to preapproved work and explicit limits.` | L2-032 |
| `Preview exactly what will leave this device.` | L2-031, L2-054 |
| `Use a real, configurable server-side Tutti client with TLS validation, per-client credentials and scoped capabilities.` | L2-036, L2-052 |
| `Submit jobs or start permitted saved workflows` | L2-037, L2-043 |
| `reconcile actual agent attribution and available usage, link results to the roadmap, surface progress and logs when supported` | L2-018, L2-035, L2-040 |
| `let the user stop further dispatch, cancel allowed jobs and safely retry.` | L2-033, L2-041 |
| `Persist idempotency keys, reservations and an audit trail.` | L2-038, L2-044 |
| `Recover on restart, unavailable workers, rate limits, ambiguous responses and sign-in failures without double spending or repeating work.` | L2-038, L2-039, L2-042, L2-056 |
| `Never imply a provider was forced when Tutti selected it.` | L2-034 |
| `Require approval for any substitution outside the approved set.` | L2-034 |
| `Accept evidence before closing a feature.` | L2-035 |

## Core loop: on-device assistance

| Brief text | Requirements |
| --- | --- |
| `Offer on-device Google Gemini Nano through the browser Prompt API (LanguageModel) to turn a goal into proposed milestones, split work into bounded tasks, critique alignment and refine a Tutti prompt.` | L2-045, L2-046 |
| `Use only selected local context.` | L2-046, L2-054 |
| `Show model support, explicit user-triggered download and progress, cancellation and retry.` | L2-045, L2-046 |
| `Validate structured proposals and show editable diffs with apply, reject and undo.` | L2-047 |
| `Keep inference local with no silent cloud fallback.` | L2-046 |
| `Model text may never authorize work.` | L2-048 |
| `Preserve full manual planning and deterministic ranking without the model.` | L2-045, L2-048 |

## Core loop: weekly review

| Brief text | Requirements |
| --- | --- |
| `Review progress weekly with outcomes, alignment, backlog drift, completed work, failed jobs, utilization and unused allowance by provider/window, estimate accuracy and next commitments.` | L2-049, L2-050 |
| `Distinguish accepted work from observed outcome changes.` | L2-050, L2-035 |

## Proof

| Brief text | Requirements |
| --- | --- |
| `Use a controllable clock, deterministic Tutti contract fixtures and browser tests.` | L2-059, L2-069 |
| `Show that attractive unrelated work never wins just to use tokens.` | L2-071 |
| `Exercise all four profiles, simultaneous short and weekly windows, unknown data, reset during execution, a blocked dependency, an over-budget item, a late duplicate result, an outage and a restart.` | L2-071, L2-016 |
| `Example: with 12 included requests left and 2 reserved, schedule an approved 10-request regression task advancing the active goal.` | L2-070 |
| `Skip an unrelated 1-request task and an 11-request task.` | L2-070 |
| `Replaying dispatch creates exactly one Tutti job.` | L2-070, L2-038 |
| `Confirm the result and update the goal metric separately.` | L2-070, L2-035 |
| `Verify responsive layouts at 360, 768 and 1280+ px, keyboard and touch, WCAG 2.2 AA, both themes and reduced motion.` | L2-060, L2-064, L2-065, L2-066, L2-072 |
| `Test with and without the model.` | L2-072 |
| `Record any live verification gaps honestly.` | L2-073 |
| `Do not use real owner work, incur additional charges or enqueue real downstream tasks as test data.` | L2-069, L2-052, L2-053 |
