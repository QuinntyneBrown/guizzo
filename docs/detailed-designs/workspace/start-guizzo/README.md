# Start Guizzo

## Overview

The first run gives the owner an empty workspace or an explicitly selected sample. A sample is an isolated collection of fictional records for trying the planner.

## Description

Angular `SetupPage` follows the [welcome mock](../../../mocks/pages/welcome/default.html). `SetupClient` maps API replies to view state. ASP.NET Core `SetupEndpoints` delegates to `SetupHandler`. EF Core maps `Workspace` in the local store. `BOOT` runs during host initialization before any route accepts traffic.

The proposed quick start restores Node and .NET dependencies, builds Angular assets and launches one local host on a free configured port beside Tutti. Startup compares migration history before serving requests or starting the planner.

The host upgrades a consistent copy under exclusive access and swaps it in only after integrity checks. Failure retains the prior file and reports a local startup error. A sample workspace owns goals, linked tasks and all four profiles with overlapping and unknown windows. Workspace keys scope every relation. Sample removal targets that key alone. The dispatch boundary rejects any sample ancestry.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Migrate` | `BOOT migrate` | Create or migrate schema before serving | Newer file or failed upgrade — stop host and retain original file |
| `Open` | `GET /api/workspace` | Return local workspace without external dependencies | No selection — offer optional sample with empty default |
| `Sample` | `POST /api/workspace/sample` | Seed isolated fictional rows and forbid send | No consent — keep empty workspace |
| `Remove` | `DELETE /api/workspace/sample` | Remove only sample rows | Real workspace — reject removal |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-055` | `L1-012` | Data is kept in relational storage changed only by versioned migrations. |
| `L2-067` | `L1-015` | Angular front end, ASP.NET Core API, relational storage and a background planner. Each component has separate `.ts`, `.html` and `.scss` files, BEM classes and design tokens. |
| `L2-068` | `L1-015` | One documented local quick start gives an empty start or opt-in realistic sample data. |

## Diagrams

The first run gives the owner an empty workspace or an explicitly selected sample.

![Start Guizzo — c4 context](diagrams/c4-context.png)

Angular presents the welcome surface. The .NET host accesses `Workspace` through SQLite.

![Start Guizzo — c4 container](diagrams/c4-container.png)

`SetupHandler` coordinates the operations below.

![Start Guizzo — c4 component](diagrams/c4-component.png)

The handler uses `Workspace` facts to construct a typed page result.

![Start Guizzo — class](diagrams/class.png)

`Migrate` — compare installed and supported schema.

![Start Guizzo — sequence migrate](diagrams/sequence-migrate.png)

`Open` — check active workspace.

![Start Guizzo — sequence open](diagrams/sequence-open.png)

`Sample` — check explicit opt-in.

![Start Guizzo — sequence sample](diagrams/sequence-sample.png)

`Remove` — verify sample workspace key.

![Start Guizzo — sequence remove](diagrams/sequence-remove.png)
