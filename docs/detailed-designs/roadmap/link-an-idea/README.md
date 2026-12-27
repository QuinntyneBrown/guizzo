# Link an idea

## Overview

The inbox holds ideas outside the roadmap. A milestone marks a stage of a goal, and a feature groups the work for that stage.

## Description

Angular `InboxPage` follows the [inbox mock](../../../mocks/pages/inbox/default.html). `InboxClient` maps API replies to view state. ASP.NET Core `InboxEndpoints` delegates to `InboxHandler`. EF Core maps `Idea` in the local store.

One work row retains its ID through capture and linkage. A nullable feature key identifies inbox entries. Foreign keys connect feature to milestone and milestone to goal. Project and repository links at each level retain the allowed ref. A removal preview lists affected IDs and versions. Confirmation detaches the rows and clears obsolete approvals in one transaction.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Capture` | `POST /api/ideas` | Insert unlinked draft outside planner | Empty title — focus title |
| `Link` | `PUT /api/ideas/{id}/feature` | Update feature key and append history | Missing parent — keep idea in inbox |
| `Detach` | `POST /api/roadmap/detach` | Clear feature links before parent removal | Changed or unconfirmed — return affected items |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-003` | `L1-001` | Goals contain milestones; milestones contain candidate features; features contain work items. Projects and repositories (URL and allowed ref) link to milestones, features and work items. The inbox holds ideas with no link. |

## Diagrams

The inbox holds ideas outside the roadmap.

![Link an idea — c4 context](diagrams/c4-context.png)

Angular presents the inbox surface. The .NET host accesses `Idea` through SQLite.

![Link an idea — c4 container](diagrams/c4-container.png)

`InboxHandler` coordinates the operations below.

![Link an idea — c4 component](diagrams/c4-component.png)

The handler uses `Idea` facts to construct a typed page result.

![Link an idea — class](diagrams/class.png)

`Capture` — check title.

![Link an idea — sequence capture](diagrams/sequence-capture.png)

`Link` — resolve goal and project path.

![Link an idea — sequence link](diagrams/sequence-link.png)

`Detach` — compare confirmed descendant set.

![Link an idea — sequence detach](diagrams/sequence-detach.png)
