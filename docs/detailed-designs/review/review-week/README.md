# Review week

## Overview

The weekly review compares accepted work with measured outcomes. A commitment moves a chosen task into the Now horizon for the coming week.

## Description

Angular `WeeklyPage` follows the [weekly review mock](../../../mocks/pages/weekly-review/default.html). `WeeklyClient` maps API replies to view state. ASP.NET Core `WeeklyEndpoints` delegates to `WeeklyHandler`. EF Core maps `Commitment` in the local store.

The handler resolves consecutive local Monday midnights independently and queries the half-open UTC interval. It joins accepted work, check-ins, failure events, alignment, drift and per-window usage.

It subtracts estimated from reported amounts only for comparable units. Without a check-in the review reports no observed change. A saved review revision and contributing event IDs identify late corrections. The owner sees the affected figures marked revised.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Summarize` | `GET /api/review/weeks/{date}` | Project sections with revised markers | Empty section — explain missing evidence |
| `Commit` | `POST /api/review/commitments` | Save week and move selected items to Now without approval | Stale selection — return conflicting items |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-049` | `L1-010` | The review of a week (A-09) shows outcomes, alignment, backlog drift, completed work, failed jobs, utilization and unused allowance by provider and window, and estimate accuracy. |
| `L2-050` | `L1-010` | The review separates accepted work from observed metric changes and records next week's commitments. |

## Diagrams

The weekly review compares accepted work with measured outcomes.

![Review week — c4 context](diagrams/c4-context.png)

Angular presents the weekly review surface. The .NET host accesses `Commitment` through SQLite.

![Review week — c4 container](diagrams/c4-container.png)

`WeeklyHandler` coordinates the operations below.

![Review week — c4 component](diagrams/c4-component.png)

The handler uses `Commitment` facts to construct a typed page result.

![Review week — class](diagrams/class.png)

`Summarize` — resolve local week and contributing revisions.

![Review week — sequence summarize](diagrams/sequence-summarize.png)

`Commit` — validate selected backlog versions.

![Review week — sequence commit](diagrams/sequence-commit.png)
