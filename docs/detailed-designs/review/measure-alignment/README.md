# Measure alignment

## Overview

Alignment measures the share of accepted effort directed at active goals. Drift identifies neglected goals and work that does not advance them.

## Description

Angular `AlignmentPage` follows the [weekly review mock](../../../mocks/pages/weekly-review/default.html). `AlignmentClient` maps API replies to view state. ASP.NET Core `AlignmentEndpoints` delegates to `AlignmentHandler`. EF Core maps `AcceptedWork` in the local store.

The query filters acceptance snapshots by period, excluding failed and unfinished items. It groups by historical goal ID for the per-goal figure and includes unlinked points in the overall denominator.

Eight aligned points out of ten yield 80% even after a later pause. A separate query compares active goals to accepted links and checks target dates and zero-contribution Ready items. Metric readings and window utilization have separate definitions and labels.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Measure` | `GET /api/review/alignment` | Return percentages and both totals beside metric changes | Empty denominator — return no accepted work |
| `Inspect` | `GET /api/review/drift` | List unaligned share and affected goals or items | No departures — name period with no detected drift |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-026` | `L1-005` | For a period, alignment = effort points of accepted items linked to an Active goal with contribution above 0, divided by effort points of all accepted items (A-04). It is shown overall and per goal, beside each goal's metric change. |
| `L2-027` | `L1-005` | Drift shows where work departs from the goals: the unaligned share (100% − alignment), Active goals with no accepted work in the period, goals past their target date and ready backlog items with contribution 0. |
| `L2-029` | `L1-006` | Alignment, goal progress and capacity efficiency are three separately labelled measures. No score combines them, and using more capacity never counts as progress. |

## Diagrams

Alignment measures the share of accepted effort directed at active goals.

![Measure alignment — c4 context](diagrams/c4-context.png)

Angular presents the weekly review surface. The .NET host accesses `AcceptedWork` through SQLite.

![Measure alignment — c4 container](diagrams/c4-container.png)

`AlignmentHandler` coordinates the operations below.

![Measure alignment — c4 component](diagrams/c4-component.png)

The handler uses `AcceptedWork` facts to construct a typed page result.

![Measure alignment — class](diagrams/class.png)

`Measure` — sum accepted points and aligned subset.

![Measure alignment — sequence measure](diagrams/sequence-measure.png)

`Inspect` — join period activity to goals and backlog.

![Measure alignment — sequence inspect](diagrams/sequence-inspect.png)
