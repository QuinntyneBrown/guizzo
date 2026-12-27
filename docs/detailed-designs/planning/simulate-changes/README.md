# Simulate changes

## Overview

A simulation compares a proposed plan with the current one. A slip is work that loses its intended place or misses its target.

## Description

Angular `SimulationPage` follows the [what if mock](../../../mocks/pages/what-if/default.html). `SimulationClient` maps API replies to view state. ASP.NET Core `SimulationEndpoints` delegates to `SimulationHandler`. EF Core maps `Scenario` in the local store.

The query overlays capacity, priority, effort and time changes on an immutable snapshot. The forecast flags a slip when the earliest feasible finish exceeds the deadline. The duration source beyond known bounds remains `<TO SUPPLY>`.

The same ranking function runs against a private ledger and simulated clock. A join by work ID explains lost placements. Apply accepts only listed editable changes. The handler revalidates against live time and invalidates affected approvals. A simulated clock never replaces the operating clock.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Compare` | `POST /api/simulations` | Diff by stable item ID | Placement lost — attach first blocking fact |
| `Apply` | `POST /api/plan/changes` | Save selected edits and request new plan | Invalid or stale change — return conflict without writes |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-024` | `L1-004` | The owner edits the plan, simulates changes to capacity, priority, effort or time without saving them, and sees which work will slip. |

## Diagrams

A simulation compares a proposed plan with the current one.

![Simulate changes — c4 context](diagrams/c4-context.png)

Angular presents the what if surface. The .NET host accesses `Scenario` through SQLite.

![Simulate changes — c4 container](diagrams/c4-container.png)

`SimulationHandler` coordinates the operations below.

![Simulate changes — c4 component](diagrams/c4-component.png)

The handler uses `Scenario` facts to construct a typed page result.

![Simulate changes — class](diagrams/class.png)

`Compare` — rank isolated scenario.

![Simulate changes — sequence compare](diagrams/sequence-compare.png)

`Apply` — check base revision and constraints.

![Simulate changes — sequence apply](diagrams/sequence-apply.png)
