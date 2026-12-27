# Rank work

## Overview

The planner chooses a task and provider together. A candidate pairs a task with one confirmed account. A placement earmarks capacity inside a plan revision.

## Description

Angular `RankingPage` follows the [next action mock](../../../mocks/pages/next-action/default.html). `RankingClient` maps API replies to view state. ASP.NET Core `RankingEndpoints` delegates to `RankingHandler`. EF Core projects `Candidate` from work, provider and window rows.

The handler evaluates each pair against the ten numbered checks in order. It retains the first failure and failing window. It selects the earliest eligible reset per task, breaking ties by the specified provider order.

A lexicographic comparer returns both order and first differing key. A local ledger subtracts each winning estimate from every applicable window. The next iteration rechecks remaining pairs against that ledger. Dispatch converts the placement into a durable reservation without counting it twice. Cross-unit fit ties without calibration remain an open ordering decision, `<TO SUPPLY>`.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Evaluate` | `GET /api/plan/eligibility` | Collect eligible account pairs | First failed predicate — return number and offending fact |
| `Rank` | `GET /api/plan/ranking` | Sort by pin, priority and descending product | Equal priority and value product — compare deadline, risk, fit and ID |
| `Allocate` | `GET /api/plan` | Debit all applicable windows in plan copy | Any window too small — skip pair and examine smaller tasks |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-020` | `L1-004` | Before ranking, each item passes these in order, and the first failure is its explanation: (1) linked to an Active goal with contribution above 0; (2) dependencies met; (3) Ready and approved; (4) any repository and ref allowed; (5) provider enabled and approved for the item and repository; (6) account confirmed as signed in; (7) an estimate, direct or by owner calibration, in the unit of every window; (8) every window Current or Estimated and the estimate not above available; (9) no unresolved `agent-limit`, `agent-signed-out` or `missing-capabilities`; (10) concurrency (A-03), approval limits, cost and safety limits. |
| `L2-021` | `L1-004` | An item needs room in every window that applies to its provider account. A scheduled item holds its estimate in each of them. |
| `L2-022` | `L1-004` | Eligible items are ordered by: owner pin; goal priority (1 first); contribution × value (higher first); deadline (earlier first, none last); allowance at risk (provider whose window resets soonest with available above 0 first); fit (larger estimate first); item ID (A-02). Where an item has several eligible providers, the one whose window resets soonest is chosen, then by the order `claude`, `codex`, `agy`, `copilot`. |
| `L2-023` | `L1-004` | After higher-ranked work is placed, smaller eligible items fill the remaining capacity, including tests, documentation and reviews tied to the same outcomes. |

## Diagrams

The planner chooses a task and provider together.

![Rank work — c4 context](diagrams/c4-context.png)

Angular presents the next action surface. The .NET host accesses `Candidate` through SQLite.

![Rank work — c4 container](diagrams/c4-container.png)

`RankingHandler` coordinates the operations below.

![Rank work — c4 component](diagrams/c4-component.png)

The handler uses `Candidate` facts to construct a typed page result.

![Rank work — class](diagrams/class.png)

`Evaluate` — run constraints 1 through 10 in order.

![Rank work — sequence evaluate](diagrams/sequence-evaluate.png)

`Rank` — choose earliest reset then provider order.

![Rank work — sequence rank](diagrams/sequence-rank.png)

`Allocate` — walk ranked pairs against residual balances.

![Rank work — sequence allocate](diagrams/sequence-allocate.png)
