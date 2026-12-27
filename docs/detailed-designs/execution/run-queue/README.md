# Run queue

## Overview

A rolling queue delegates the timing of preapproved jobs. Its limits bound which work leaves the device before an expiry instant.

## Description

Angular `QueuePage` follows the [queue mock](../../../mocks/pages/queue/default.html). `QueueClient` maps API replies to view state. ASP.NET Core `QueueEndpoints` delegates to `QueueHandler`. EF Core maps `QueuePolicy` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

The editor requires provider and repository lists, job count, amounts per window, concurrency and expiry within seven days. The worker reloads counters and policy under the dispatch write lock.

It checks each ranked item against the policy and exact approval. A unique dispatch ID charges counters once in the reservation transaction. Replay consumes no additional slot. The queue excludes workflows and retries without fresh approval. A stop flag fences new sends while existing jobs continue.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Enable` | `PUT /api/queue` | Persist policy and expiry | Missing or out of range — keep queue off and focus field |
| `Schedule` | `TICK queue` | Commit next approved envelope and counters | Limit reached or approval removed — record reason without sending |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-032` | `L1-007` | An opt-in queue sends preapproved work within explicit limits: allowed providers and repositories, maximum jobs, maximum amount per window, concurrency and expiry (A-11). |

## Diagrams

A rolling queue delegates the timing of preapproved jobs.

![Run queue — c4 context](diagrams/c4-context.png)

Angular presents the queue surface. The .NET host accesses `QueuePolicy` through SQLite.

![Run queue — c4 container](diagrams/c4-container.png)

`QueueHandler` coordinates the operations below. The worker also invokes it for due work.

![Run queue — c4 component](diagrams/c4-component.png)

The handler uses `QueuePolicy` facts to construct a typed page result.

![Run queue — class](diagrams/class.png)

`Enable` — validate all explicit limits.

![Run queue — sequence enable](diagrams/sequence-enable.png)

`Schedule` — check stop, expiry, eligibility and remaining limits.

![Run queue — sequence schedule](diagrams/sequence-schedule.png)
