# Control jobs

## Overview

Stopping dispatch prevents new sends. Cancellation asks Tutti to end one job. A retry creates a separate attempt after a known failure or cancellation.

## Description

Angular `ControlPage` follows the [jobs mock](../../../mocks/pages/jobs/default.html). `ControlClient` maps API replies to view state. ASP.NET Core `ControlEndpoints` delegates to `ControlHandler`. EF Core maps `JobControl` in the local store.

The stop action serializes with sender claims and changes no running job. Cancellation records one pending intent per job. A running acknowledgement leaves the hold open. A conflict prompts a fresh read. A terminal read wins even when success races cancellation. The settlement handler accounts for usage once. Retry routes through a fresh preview with a new ID, approval, key and reservation.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Stop` | `POST /api/dispatch/stop` | Fence sends without issuing cancellations | Already stopped — return existing stop state |
| `Cancel` | `POST /api/jobs/{id}/cancel` | Record cancelling until terminal read then settle | Final or already cancelling — return latest status |
| `Retry` | `POST /api/jobs/{id}/retry-preview` | Create separate unapproved preview | Unresolved or succeeded — refuse duplicate work |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-033` | `L1-007` | "Stop dispatch" stops Guizzo sending and cancels nothing. "Cancel job" asks Tutti to cancel one job. A retry is a new dispatch with its own reservation and approval (A-14). |
| `L2-041` | `L1-008` | A cancel is complete only when a final status is read. |

## Diagrams

Stopping dispatch prevents new sends.

![Control jobs — c4 context](diagrams/c4-context.png)

Angular presents the jobs surface. The .NET host accesses `JobControl` through SQLite.

![Control jobs — c4 container](diagrams/c4-container.png)

`ControlHandler` coordinates the operations below.

![Control jobs — c4 component](diagrams/c4-component.png)

The handler uses `JobControl` facts to construct a typed page result.

![Control jobs — class](diagrams/class.png)

`Stop` — check sender state.

![Control jobs — sequence stop](diagrams/sequence-stop.png)

`Cancel` — check ownership and pending intent.

![Control jobs — sequence cancel](diagrams/sequence-cancel.png)

`Retry` — check resolved failure or cancellation.

![Control jobs — sequence retry](diagrams/sequence-retry.png)
