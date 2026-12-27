# Forecast usage

## Overview

The forecast estimates usage before a reset. Efficiency measures how much usable allowance already went to work. Each figure belongs to one period and unit.

## Description

Angular `ForecastPage` follows the [capacity mock](../../../mocks/pages/capacity/default.html). `ForecastClient` maps API replies to view state. ASP.NET Core `ForecastEndpoints` delegates to `ForecastHandler`. EF Core maps `WindowSummary` in the local store.

The query joins observations, reservations and plan placements by period ID. Each placement contributes once, moving from planned to held on approval for send. Available subtracts held and reserve from remaining.

Projected unused subtracts forecast from allowance less reserve with a floor of zero. An estimate flag propagates through arithmetic. Missing inputs and a zero denominator suppress the affected ratios. History lists omitted periods alongside averages by unit.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Project` | `GET /api/windows/forecast` | Calculate projected unused before reset | Unknown input — return unknown projection |
| `Compare` | `GET /api/windows/history` | Group by account, window and unit | Undefined ratio — explain omission from averages |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-019` | `L1-003` | Per window Guizzo shows available, remaining, held, used, reset instant and zone, history, forecast and projected unused capacity. The forecast is used plus held plus the estimates of planned work that fits before reset. |
| `L2-028` | `L1-006` | For each window and unit, usable = allowance − reserve, efficiency = used / usable (A-05), and unused = max(0, usable − used). Projected unused applies the same to the forecast. |

## Diagrams

The forecast estimates usage before a reset.

![Forecast usage — c4 context](diagrams/c4-context.png)

Angular presents the capacity surface. The .NET host accesses `WindowSummary` through SQLite.

![Forecast usage — c4 container](diagrams/c4-container.png)

`ForecastHandler` coordinates the operations below.

![Forecast usage — c4 component](diagrams/c4-component.png)

The handler uses `WindowSummary` facts to construct a typed page result.

![Forecast usage — class](diagrams/class.png)

`Project` — sum used, held and fitting unsent amounts.

![Forecast usage — sequence project](diagrams/sequence-project.png)

`Compare` — divide used by usable per period.

![Forecast usage — sequence compare](diagrams/sequence-compare.png)
