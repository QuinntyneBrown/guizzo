# Recover dispatch

## Overview

Recovery resolves an attempt whose answer was lost. An ambiguous attempt may still be running and retains its capacity hold.

## Description

Angular `RecoveryPage` follows the [jobs mock](../../../mocks/pages/jobs/default.html). `RecoveryClient` maps API replies to view state. ASP.NET Core `RecoveryEndpoints` delegates to `RecoveryHandler`. EF Core maps `PendingAttempt` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

An ASP.NET Core hosted service acquires a database lease and scans open attempts before enabling new sends. It persists first send time before network I/O. Known IDs permit reads only.

For unknown IDs, timeout, disconnect, 502 and 503 use increasing delays and the original bytes and key. At 23 h the worker switches to paged lookup by dispatch ID ahead of the 24 h key expiry. It verifies title or detail key and links only a unique match. A failed pass exposes the fault and schedules another. Queue limits and counts survive restart.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Resume` | `TICK startup` | Reconcile each open attempt before opening send gate | Another pass holds lease — skip duplicate pass |
| `Replay` | `TICK retry` | Link original or deduplicated job once | Age at least 23 h or ID known — switch to lookup or read only |
| `Lookup` | `TICK lookup` | Link unique match or mark ambiguous and retain hold | Client identity changed — keep hold pending owner decision |
| `Classify` | `TICK response` | Keep 404 unknown, reread 409, respect Retry-After on 429, back off on transport errors | 400, 401, 403 or 422 — release on 400, halt auth on 401, flag config on 403 or defect on 422 |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-038` | `L1-008` | The dispatch ID, reservation, body bytes and key are committed in one transaction before sending. Tutti keeps keys for only 24 hours. |
| `L2-039` | `L1-008` | Each error status has the behaviour in the integration contracts. Every error is shown with what happened, whether anything could still be running and what to do. |
| `L2-056` | `L1-012` | The background planner keeps its state in storage and reconciles before it sends anything. |

## Diagrams

Recovery resolves an attempt whose answer was lost.

![Recover dispatch — c4 context](diagrams/c4-context.png)

Angular presents the jobs surface. The .NET host accesses `PendingAttempt` through SQLite.

![Recover dispatch — c4 container](diagrams/c4-container.png)

`RecoveryHandler` coordinates the operations below. The worker also invokes it for due work.

![Recover dispatch — c4 component](diagrams/c4-component.png)

The handler uses `PendingAttempt` facts to construct a typed page result.

![Recover dispatch — class](diagrams/class.png)

`Resume` — acquire lease and scan pending rows.

![Recover dispatch — sequence resume](diagrams/sequence-resume.png)

`Replay` — check unknown job ID and persisted deadline.

![Recover dispatch — sequence replay](diagrams/sequence-replay.png)

`Lookup` — resolve original destination and client.

![Recover dispatch — sequence lookup](diagrams/sequence-lookup.png)

`Classify` — classify last HTTP failure.

![Recover dispatch — sequence classify](diagrams/sequence-classify.png)
