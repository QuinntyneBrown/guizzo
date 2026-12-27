# Organize work

## Overview

A horizon groups work by intent into Now, Next or Later. The owner also views the same tasks by date or goal.

## Description

Angular `RoadmapPage` follows the [plan mock](../../../mocks/pages/plan/default.html). `RoadmapClient` maps API replies to view state. ASP.NET Core `RoadmapEndpoints` delegates to `RoadmapHandler`. EF Core maps `Placement` in the local store.

The query applies goal, provider, readiness and approval filters before grouping. Stable item IDs preserve selection across tabs. The compact row exposes title, goal, state and next step. A move sends the neighbour ID and list revision. The handler renumbers the affected group atomically. Display order grants no dispatch priority.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Browse` | `GET /api/plan/items` | Page stable groups with filter summary | Missing date or goal — include labelled fallback group |
| `Move` | `PUT /api/plan/order` | Persist position and new group revision | List changed — refresh before moving |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-006` | `L1-001` | Work is planned by horizon (`Now`, `Next`, `Later`), by date and by goal, with filters, reordering and a compact list on small screens. |

## Diagrams

A horizon groups work by intent into Now, Next or Later.

![Organize work — c4 context](diagrams/c4-context.png)

Angular presents the plan surface. The .NET host accesses `Placement` through SQLite.

![Organize work — c4 container](diagrams/c4-container.png)

`RoadmapHandler` coordinates the operations below.

![Organize work — c4 component](diagrams/c4-component.png)

The handler uses `Placement` facts to construct a typed page result.

![Organize work — class](diagrams/class.png)

`Browse` — group filtered items by chosen dimension.

![Organize work — sequence browse](diagrams/sequence-browse.png)

`Move` — check neighbour and group revision.

![Organize work — sequence move](diagrams/sequence-move.png)
