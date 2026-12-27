# Apply proposal

## Overview

A proposal is a suggested edit to planning text or structure. A diff shows each addition and change before the owner decides whether to save it.

## Description

Angular `ProposalPage` follows the [assist mock](../../../mocks/pages/assist/default.html). `ProposalClient` maps API replies to view state. ASP.NET Core `ProposalEndpoints` delegates to `ProposalHandler`. EF Core maps `ChangeSet` in the local store. `DraftAdapter` in Angular manages the local draft. The server handler only handles reviewed changes. Operations marked `LOCAL` stay inside the browser.

The Angular editor displays selected context for milestone drafting, task splitting, alignment critique or prompt refinement. The browser adapter submits only that selection. Abort, quota failure and schema errors retain the draft locally.

Reject discards the proposal. Apply sends only reviewed fields to the server. The server repeats schema, dependency and domain checks and records previous values in the same transaction. Undo uses the resulting version to avoid overwriting later changes. Both writes clear affected approvals. Manual ranking remains independent of model availability.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Draft` | `LOCAL prompt` | Validate schema and label additions and edits | Abort, invalid output or quota — preserve draft and offer manual edit |
| `Apply` | `POST /api/proposals/apply` | Store approved edits and inverse data and clear approvals | Forbidden field or cycle — return field errors without saving |
| `Undo` | `POST /api/proposals/{id}/undo` | Restore prior values and clear approvals | Intervening edit — show conflict beside proposal |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-046` | `L1-009` | The model can propose milestones for a goal, split work into bounded tasks, critique alignment and refine a Tutti prompt, from context the owner selected. |
| `L2-047` | `L1-009` | Output is validated against a schema and shown as an editable diff with apply, reject and undo. |
| `L2-048` | `L1-009` | Model text never approves work, changes limits, capacity or ranking, or dispatches. |

## Diagrams

A proposal is a suggested edit to planning text or structure.

![Apply proposal — c4 context](diagrams/c4-context.png)

Angular presents the assist surface. The .NET host accesses `ChangeSet` through SQLite.

![Apply proposal — c4 container](diagrams/c4-container.png)

`ProposalHandler` coordinates the operations below.

![Apply proposal — c4 component](diagrams/c4-component.png)

The handler uses `ChangeSet` facts to construct a typed page result.

![Apply proposal — class](diagrams/class.png)

`Draft` — send selected context to browser session.

![Apply proposal — sequence draft](diagrams/sequence-draft.png)

`Apply` — reject authority fields and check graph.

![Apply proposal — sequence apply](diagrams/sequence-apply.png)

`Undo` — match post-apply versions.

![Apply proposal — sequence undo](diagrams/sequence-undo.png)
