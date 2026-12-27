# Record progress

## Overview

A check-in is a dated reading of a goal metric. It distinguishes a measured change from the completion of a task.

## Description

Angular `ProgressPage` follows the [goals mock](../../../mocks/pages/goals/default.html). `ProgressClient` maps API replies to view state. ASP.NET Core `ProgressEndpoints` delegates to `ProgressHandler`. EF Core maps `CheckIn` in the local store.

The editor opens from the goal or an accepted result. The handler appends the reading and queries the latest by observation time, with insertion order breaking ties. It computes 100 × (latest − baseline) / (target − baseline) without clamping. A fall from 80 to 60 towards 40 produces 50%. Backdated entries revise the affected week.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Record` | `POST /api/goals/{id}/check-ins` | Append dated reading and flag review revision | Invalid reading — preserve entered value and note |
| `Measure` | `GET /api/goals/{id}/progress` | Calculate signed ratio from goal endpoints | No reading — return unknown progress |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-002` | `L1-001` | A check-in records a metric value, its time and an optional note. Progress comes only from check-ins: (latest − baseline) / (target − baseline). |

## Diagrams

A check-in is a dated reading of a goal metric.

![Record progress — c4 context](diagrams/c4-context.png)

Angular presents the goals surface. The .NET host accesses `CheckIn` through SQLite.

![Record progress — c4 container](diagrams/c4-container.png)

`ProgressHandler` coordinates the operations below.

![Record progress — c4 component](diagrams/c4-component.png)

The handler uses `CheckIn` facts to construct a typed page result.

![Record progress — class](diagrams/class.png)

`Record` — validate value against metric type.

![Record progress — sequence record](diagrams/sequence-record.png)

`Measure` — select latest check-in.

![Record progress — sequence measure](diagrams/sequence-measure.png)
