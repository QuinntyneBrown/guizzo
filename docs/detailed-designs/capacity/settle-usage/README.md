# Settle usage

## Overview

Settlement replaces a hold with the usage of a finished attempt. An unconfirmed debit records the best available estimate when the runner omits comparable figures.

## Description

Angular `SettlementPage` follows the [jobs mock](../../../mocks/pages/jobs/default.html). `SettlementClient` maps API replies to view state. ASP.NET Core `SettlementEndpoints` delegates to `SettlementHandler`. EF Core maps `Reservation` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

A unique dispatch and original period pair guards each debit. The worker reads final run fields, applies only a cited owner conversion and retains missing reports as unknown. A cancelled job keeps spent usage.

One transaction appends usage, closes all holds including projections into renewed periods, writes audit events and invalidates the plan. A correction appends a superseding entry. Retries have separate dispatch IDs.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Settle` | `TICK final` | Book comparable usage or unconfirmed estimate and release holds | Still running or already settled — keep ledger unchanged |
| `Correct` | `POST /api/usage/{id}/corrections` | Append correction and recompute balance | Correction superseded — return latest entry |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-018` | `L1-003` | A reservation stays until the job is final and its usage is settled. Where the run reports nothing comparable with the window's unit, the estimate is recorded as unconfirmed. |

## Diagrams

Settlement replaces a hold with the usage of a finished attempt.

![Settle usage — c4 context](diagrams/c4-context.png)

Angular presents the jobs surface. The .NET host accesses `Reservation` through SQLite.

![Settle usage — c4 container](diagrams/c4-container.png)

`SettlementHandler` coordinates the operations below. The worker also invokes it for due work.

![Settle usage — c4 component](diagrams/c4-component.png)

The handler uses `Reservation` facts to construct a typed page result.

![Settle usage — class](diagrams/class.png)

`Settle` — check terminal status and unique settlement.

![Settle usage — sequence settle](diagrams/sequence-settle.png)

`Correct` — check current debit version.

![Settle usage — sequence correct](diagrams/sequence-correct.png)
