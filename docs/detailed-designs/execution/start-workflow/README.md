# Start workflow

## Overview

A saved workflow is a sequence defined in Tutti. Guizzo can start an allowed workflow manually and inspect its steps. The owner accepts unknown provider and usage before starting.

## Description

Angular `WorkflowPage` follows the [send preview mock](../../../mocks/pages/send-preview/default.html). `WorkflowClient` maps API replies to view state. ASP.NET Core `WorkflowEndpoints` delegates to `WorkflowHandler`. EF Core maps `WorkflowRun` in the local store.

The handler lists allowed definitions from the client workflows route. It binds the selected ID and parameter values to a one-use preview. A request that needs agent selection follows the ordinary job path.

There is no queue entry. A lost start response stays unresolved without automatic replay. The handler stores the workflow key with its body before sending. Its lifetime follows the run, so the job replay deadline does not apply.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Start` | `POST /api/workflows/{id}/start` | Save run ID with unknown usage | Changed or not accepted — return to preview |
| `Follow` | `GET /api/workflows/runs/{id}` | Project step states and direct paused runs to Tutti | Unlinked run — refuse lookup |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-043` | `L1-008` | A saved workflow Tutti allows can be started only by hand, after the owner approves that exact workflow with its parameters and accepts that provider and usage are unknown and Guizzo cannot stop or approve it. |

## Diagrams

A saved workflow is a sequence defined in Tutti.

![Start workflow — c4 context](diagrams/c4-context.png)

Angular presents the send preview surface. The .NET host accesses `WorkflowRun` through SQLite.

![Start workflow — c4 container](diagrams/c4-container.png)

`WorkflowHandler` coordinates the operations below.

![Start workflow — c4 component](diagrams/c4-component.png)

The handler uses `WorkflowRun` facts to construct a typed page result.

![Start workflow — class](diagrams/class.png)

`Start` — verify exact parameters and acknowledgement.

![Start workflow — sequence start](diagrams/sequence-start.png)

`Follow` — check local run link.

![Start workflow — sequence follow](diagrams/sequence-follow.png)
