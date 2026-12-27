# Override suggestion

## Overview

A pin favours eligible work. A deferral hides it temporarily. A decline suppresses it until an edit or restoration.

## Description

Angular `OverridePage` follows the [next action mock](../../../mocks/pages/next-action/default.html). `OverrideClient` maps API replies to view state. ASP.NET Core `OverrideEndpoints` delegates to `OverrideHandler`. EF Core maps `Preference` in the local store.

The card sends the item revision with the preference. The planner filters active deferrals and declines before ranking, then applies pins only to passing candidates. A due-time index wakes the planner at expiry. An edit removes a decline in the same transaction. A blocked pin retains its reason.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Override` | `PUT /api/work/{id}/preference` | Save owner choice and invalidate plan | Pin fails hard check — report constraint without scheduling |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-009` | `L1-002` | The owner changes the ranking, defers work or declines a suggestion. An override never bypasses a hard constraint. |

## Diagrams

A pin favours eligible work.

![Override suggestion — c4 context](diagrams/c4-context.png)

Angular presents the next action surface. The .NET host accesses `Preference` through SQLite.

![Override suggestion — c4 container](diagrams/c4-container.png)

`OverrideHandler` coordinates the operations below.

![Override suggestion — c4 component](diagrams/c4-component.png)

The handler uses `Preference` facts to construct a typed page result.

![Override suggestion — class](diagrams/class.png)

`Override` — validate preference and expiry.

![Override suggestion — sequence override](diagrams/sequence-override.png)
