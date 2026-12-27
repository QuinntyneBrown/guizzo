# Explain next action

## Overview

The home view offers one action the owner can take now. A blocked task supplies a reason and sometimes a preparation step.

## Description

Angular `NextActionPage` follows the [next action mock](../../../mocks/pages/next-action/default.html). `NextActionClient` maps API replies to view state. ASP.NET Core `NextActionEndpoints` delegates to `NextActionHandler`. EF Core maps `Suggestion` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

The read model stores the winner, first decisive comparison for up to three alternatives and counts by first failed constraint. A diagnostic pass tests approval alone without scheduling anything.

Empty goals lead to creation. Missing windows lead to allowance entry. The card shows milestone, goal, provider rationale, reset and usage with confidence. Edits, approvals, overrides, resets, results, evidence and balance changes increment a durable input revision. The worker publishes only a matching revision. Angular refreshes on a revision event and announces the difference in place.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Explain` | `GET /api/next` | Return winner and comparison facts | No eligible item — offer setup, review or preparation with counts |
| `Rebuild` | `TICK changes` | Commit plan and publish revision | Newer input exists — discard result and repeat |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-007` | `L1-002` | The home screen leads with one next action: the highest-ranked eligible work, or the single step that would make work eligible. |
| `L2-008` | `L1-002` | Every suggestion states the goal and milestone advanced, why now, why that provider, when its allocation resets, expected usage with unit and confidence, up to three alternatives (A-18) and what is blocked. |
| `L2-010` | `L1-002` | The plan is recalculated after edits, approvals, overrides, resets, job results, evidence decisions and capacity changes. |
| `L2-025` | `L1-004` | When nothing fits, Guizzo says why and asks for suitable work or the missing fact. |

## Diagrams

The home view offers one action the owner can take now.

![Explain next action — c4 context](diagrams/c4-context.png)

Angular presents the next action surface. The .NET host accesses `Suggestion` through SQLite.

![Explain next action — c4 container](diagrams/c4-container.png)

`NextActionHandler` coordinates the operations below. The worker also invokes it for due work.

![Explain next action — c4 component](diagrams/c4-component.png)

The handler uses `Suggestion` facts to construct a typed page result.

![Explain next action — class](diagrams/class.png)

`Explain` — read latest complete plan.

![Explain next action — sequence explain](diagrams/sequence-explain.png)

`Rebuild` — rank dirty snapshot.

![Explain next action — sequence rebuild](diagrams/sequence-rebuild.png)
