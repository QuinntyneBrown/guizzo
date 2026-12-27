# Inspect history

## Overview

The audit trail is the retained account of decisions and transitions for a dispatch. It explains which actor approved, sent, corrected or settled the attempt.

## Description

Angular `HistoryPage` follows the [jobs mock](../../../mocks/pages/jobs/default.html). `HistoryClient` maps API replies to view state. ASP.NET Core `HistoryEndpoints` delegates to `HistoryHandler`. EF Core maps `AuditEvent` in the local store.

Every command appends a typed event in its state transaction. A monotonic sequence orders events with equal timestamps. Queue changes use a policy reference when no attempt exists. The event schema excludes secrets and request bodies. The jobs panel reads a cursor page by dispatch and sequence. The API exposes no update or delete operation for history.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Inspect` | `GET /api/dispatch/{id}/history` | Page redacted actor, instant and outcome records | No matching events — return empty timeline |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-044` | `L1-008` | Approvals, previews confirmed, sends, resends, answers, state changes, cancels, settlements, corrections and queue changes are appended to an audit trail (A-16). |

## Diagrams

The audit trail is the retained account of decisions and transitions for a dispatch.

![Inspect history — c4 context](diagrams/c4-context.png)

Angular presents the jobs surface. The .NET host accesses `AuditEvent` through SQLite.

![Inspect history — c4 container](diagrams/c4-container.png)

`HistoryHandler` coordinates the operations below.

![Inspect history — c4 component](diagrams/c4-component.png)

The handler uses `AuditEvent` facts to construct a typed page result.

![Inspect history — class](diagrams/class.png)

`Inspect` — resolve attempt and ordered event range.

![Inspect history — sequence inspect](diagrams/sequence-inspect.png)
