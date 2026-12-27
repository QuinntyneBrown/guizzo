# Accept evidence

## Overview

Evidence is the result or artifact the owner judges against a task check. Successful execution moves work to review. Only the owner closes it.

## Description

Angular `EvidencePage` follows the [work item mock](../../../mocks/pages/work-item/default.html). `EvidenceClient` maps API replies to view state. ASP.NET Core `EvidenceEndpoints` delegates to `EvidenceHandler`. EF Core maps `Decision` in the local store.

The result links to the item through its dispatch ID. The reviewer records a verdict and evidence reference per check. Closure verifies the current check set and stores time, effort, contribution, goal link and goal status as an immutable snapshot. The planner reconsiders dependants after commit. A separate check-in action records any measured outcome.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Review` | `GET /api/work/{id}/evidence` | Join checks to available evidence | No successful result — expose current run state |
| `Close` | `POST /api/work/{id}/acceptance` | Commit closure snapshot and wake planner | Missing or rejected check — name open check and retain verdicts |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-035` | `L1-007` | A job result says the agent finished, not that the work is good. The owner accepts or rejects evidence against each acceptance check. |

## Diagrams

Evidence is the result or artifact the owner judges against a task check.

![Accept evidence — c4 context](diagrams/c4-context.png)

Angular presents the work item surface. The .NET host accesses `Decision` through SQLite.

![Accept evidence — c4 container](diagrams/c4-container.png)

`EvidenceHandler` coordinates the operations below.

![Accept evidence — c4 component](diagrams/c4-component.png)

The handler uses `Decision` facts to construct a typed page result.

![Accept evidence — class](diagrams/class.png)

`Review` — resolve dispatch result and artifacts.

![Accept evidence — sequence review](diagrams/sequence-review.png)

`Close` — check each owner verdict and reference.

![Accept evidence — sequence close](diagrams/sequence-close.png)
