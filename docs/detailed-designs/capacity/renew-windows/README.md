# Renew windows

## Overview

A reset ends an allowance period. A hold is capacity set aside for an open attempt. It follows that attempt across a reset until usage settles.

## Description

Angular `RenewalPage` follows the [capacity mock](../../../mocks/pages/capacity/default.html). `RenewalClient` maps API replies to view state. ASP.NET Core `RenewalEndpoints` delegates to `RenewalHandler`. EF Core maps `Period` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

The hosted planner advances each due definition under a unique window and start key. It repeats through missed periods, leaving absent usage unknown. The next local occurrence uses the first instant of a repeated time or the next valid instant after a gap.

Open reservation IDs project into the current period without copying debits. Settlement posts once to the original period. An owner transfer reverses and rebooks that entry atomically.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Advance` | `TICK resets` | Open Estimated allowance and project holds | No fixed renewal — open Unknown period and carry open holds |
| `Display` | `GET /api/windows/resets` | Keep original instant and rule | Zone differs — supply both zone labels |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-016` | `L1-003` | At a reset the window closes and a new one opens: Estimated if it renews with a fixed allowance, otherwise Unknown. Windows of one account reset independently. |
| `L2-059` | `L1-012` | Instants are stored in UTC, zones as IANA names, and all time comes from one injectable clock. |

## Diagrams

A reset ends an allowance period.

![Renew windows — c4 context](diagrams/c4-context.png)

Angular presents the capacity surface. The .NET host accesses `Period` through SQLite.

![Renew windows — c4 container](diagrams/c4-container.png)

`RenewalHandler` coordinates the operations below. The worker also invokes it for due work.

![Renew windows — c4 component](diagrams/c4-component.png)

The handler uses `Period` facts to construct a typed page result.

![Renew windows — class](diagrams/class.png)

`Advance` — find all elapsed boundaries.

![Renew windows — sequence advance](diagrams/sequence-advance.png)

`Display` — convert UTC instants using viewer zone.

![Renew windows — sequence display](diagrams/sequence-display.png)
