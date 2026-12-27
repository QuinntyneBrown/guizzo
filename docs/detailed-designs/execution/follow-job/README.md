# Follow job

## Overview

A job is a Tutti execution record. Its stream supplies timely updates while a detail read establishes the actual agent, status and usage.

## Description

Angular `MonitorPage` follows the [jobs mock](../../../mocks/pages/jobs/default.html). `MonitorClient` maps API replies to view state. ASP.NET Core `MonitorEndpoints` delegates to `MonitorHandler`. EF Core maps `JobSnapshot` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

The worker resumes events with Last-Event-ID and clears output on reset. It deduplicates cursors and ignores late updates after settlement. Output and artifact names render as text with explicit unavailable labels.

Optional callback support checks the contract signature and five-minute age before scheduling a read. The initial transport uses streams and polling with callbacks disabled. A waiting reason maps to a remedy and a cancel action. A limit blocks the provider until an owner capacity update or a later job runs on that agent. The approximate waiting time never edits a reset. If approval lapses or the window closes before start, manual mode offers cancellation and the queue requests it.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Observe` | `TICK events` | Update status, actual agent and output cursor | Invalid, duplicate or late — reject or ignore without changing state |
| `Wait` | `TICK waiting` | Persist provider block independently of allowance | Waiting past approval or reset — offer cancel or request it in queue mode |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-040` | `L1-008` | Guizzo shows status, waiting reason, actual agent, usage, output and artifacts when Tutti supplies them, from streams or reads. Callbacks are optional hints. |
| `L2-042` | `L1-008` | A queued job can wait on a limit, sign-in, missing agent or busy or absent computer. These are states, not failures. |

## Diagrams

A job is a Tutti execution record.

![Follow job — c4 context](diagrams/c4-context.png)

Angular presents the jobs surface. The .NET host accesses `JobSnapshot` through SQLite.

![Follow job — c4 container](diagrams/c4-container.png)

`MonitorHandler` coordinates the operations below. The worker also invokes it for due work.

![Follow job — c4 component](diagrams/c4-component.png)

The handler uses `JobSnapshot` facts to construct a typed page result.

![Follow job — class](diagrams/class.png)

`Observe` — validate hint age, signature if applicable and cursor.

![Follow job — sequence observe](diagrams/sequence-observe.png)

`Wait` — read waiting reason and approval validity.

![Follow job — sequence wait](diagrams/sequence-wait.png)
