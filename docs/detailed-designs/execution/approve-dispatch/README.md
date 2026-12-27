# Approve dispatch

## Overview

A dispatch is one approved attempt to run a task. The preview is the last point at which the owner can inspect every outgoing field before Guizzo holds capacity.

## Description

Angular `DispatchPage` follows the [send preview mock](../../../mocks/pages/send-preview/default.html). `DispatchClient` maps API replies to view state. ASP.NET Core `DispatchEndpoints` delegates to `DispatchHandler`. EF Core maps `Envelope` in the local store. `PlannerWorker` runs the scheduled operations marked `TICK` independently of open pages.

The server allocates a dispatch UUID and serializes an allowlisted job once. The title and prompt include that ID. After insertion the title spans 1–200 characters and the prompt spans 1–65,536.

Serialized UTF-8 bodies above 128 KiB fail before reservation. The body pins one approved agent capability, localOnly true, maxAttempts 1 and the approved time limit. Publication defaults off. The preview exposes the complete decoded body, destination, provider, confirmed account and estimates per window. Dismissal releases no capacity because preview creates no hold. Confirmation binds the immutable bytes and local facts to the work version. A unique preview ID absorbs double clicks. A filtered unique index permits one unresolved attempt per work item. A deduplicated job already linked to another attempt releases the redundant hold and points to the existing settlement. Under a write lock the handler repeats all hard checks and rejects sample data. A durable sender transmits the stored bytes with bearer authentication and the UUID as idempotency key. The selected account is an owner assertion. A different actual agent triggers review and never initiates automatic substitution.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Preview` | `POST /api/dispatch/previews` | Store immutable preview bytes and facts | Invalid or blocked — return named reason without holding |
| `Confirm` | `POST /api/dispatch/confirm` | Commit approval, dispatch, key, bytes, holds and audit | Changed or unapproved — require another preview |
| `Send` | `TICK dispatch` | Link returned job ID to dispatch and item | Stopped or already linked — suppress new POST |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-030` | `L1-007` | Dispatch is manual unless the owner turns on the rolling queue. Approval binds to the exact request: title, prompt, repository, ref, provider, limits and publication setting. |
| `L2-031` | `L1-007` | Before sending, the owner sees exactly what will leave this device, the destination and the capacity to be held. |
| `L2-034` | `L1-007` | A request pins one approved provider. Guizzo never says it chose a model, account or computer, and a substitution outside the approved set needs a new approval. |
| `L2-037` | `L1-008` | A job request has exactly one `agent:<name>`, `localOnly: true`, `maxAttempts: 1`, the approved `timeLimitSeconds`, the dispatch ID in title and prompt, and no unknown field. |
| `L2-038` | `L1-008` | The dispatch ID, reservation, body bytes and key are committed in one transaction before sending. Tutti keeps keys for only 24 hours. |

## Diagrams

A dispatch is one approved attempt to run a task.

![Approve dispatch — c4 context](diagrams/c4-context.png)

Angular presents the send preview surface. The .NET host accesses `Envelope` through SQLite.

![Approve dispatch — c4 container](diagrams/c4-container.png)

`DispatchHandler` coordinates the operations below. The worker also invokes it for due work.

![Approve dispatch — c4 component](diagrams/c4-component.png)

The handler uses `Envelope` facts to construct a typed page result.

![Approve dispatch — class](diagrams/class.png)

`Preview` — validate schema, allowlists and bounds.

![Approve dispatch — sequence preview](diagrams/sequence-preview.png)

`Confirm` — compare bytes, versions, account and fit.

![Approve dispatch — sequence confirm](diagrams/sequence-confirm.png)

`Send` — claim committed attempt and recheck stop flag.

![Approve dispatch — sequence send](diagrams/sequence-send.png)
