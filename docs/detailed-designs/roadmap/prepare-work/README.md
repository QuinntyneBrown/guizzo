# Prepare work

## Overview

A work item is a bounded task with checks for accepting its result. Ready means the task has enough detail for review. Approval is a separate owner decision.

## Description

Angular `WorkPage` follows the [work item mock](../../../mocks/pages/work-item/default.html). `WorkClient` maps API replies to view state. ASP.NET Core `WorkEndpoints` delegates to `WorkHandler`. EF Core maps `WorkItem` in the local store.

The editor collects checks, provider choices and estimates keyed by provider and unit. Missing amounts remain unknown. The handler enforces A-01 scales. Changes to title, prompt, repository, ref, providers, estimate, time limit or publication invalidate approval.

Dependency edges have unique ordered pairs. A write lock covers reachability and insertion so concurrent edits cannot form a cycle. The planner reads accepted closure for each predecessor.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Prepare` | `PUT /api/work/{id}` | Save facts and invalidate changed approval | Incomplete readiness request — keep Draft and list missing fields |
| `Depend` | `POST /api/work/{id}/dependencies` | Insert edge and recalculate unmet checks | Self edge or return path — return named cycle without writing |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-004` | `L1-001` | Each work item has goal contribution, value and effort (A-01), dependencies, readiness (`Draft` or `Ready`), acceptance checks, approved providers, capacity estimates (amount and unit per provider) and owner approval. |
| `L2-005` | `L1-001` | Work items depend on other work items. The graph has no cycles. A dependency is met only when its item is closed with accepted evidence. |

## Diagrams

A work item is a bounded task with checks for accepting its result.

![Prepare work — c4 context](diagrams/c4-context.png)

Angular presents the work item surface. The .NET host accesses `WorkItem` through SQLite.

![Prepare work — c4 container](diagrams/c4-container.png)

`WorkHandler` coordinates the operations below.

![Prepare work — c4 component](diagrams/c4-component.png)

The handler uses `WorkItem` facts to construct a typed page result.

![Prepare work — class](diagrams/class.png)

`Prepare` — validate contribution, effort, value and checks.

![Prepare work — sequence prepare](diagrams/sequence-prepare.png)

`Depend` — walk from predecessor back to item.

![Prepare work — sequence depend](diagrams/sequence-depend.png)
