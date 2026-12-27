# Set a goal

## Overview

A goal describes an outcome the owner measures over time. Its status controls whether linked work enters the plan.

## Description

Angular `GoalPage` follows the [goals mock](../../../mocks/pages/goals/default.html). `GoalClient` maps API replies to view state. ASP.NET Core `GoalEndpoints` delegates to `GoalHandler`. EF Core maps `GoalRecord` in the local store.

The form binds a date, metric unit and direction alongside the numerical range. The handler rejects blank titles, priorities outside 1–5 and equal endpoints together. A new row starts Active. An indexed goal ID connects milestones and check-ins across status changes. Archiving preserves both histories.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Save` | `POST /api/goals` | Insert active goal and invalidate plan | One or more fields invalid — return field errors and keep draft |
| `Transition` | `PUT /api/goals/{id}/status` | Store pause, resume or archive and wake planner | Older version — return current goal beside edit |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-001` | `L1-001` | The owner creates, edits, pauses, resumes and archives goals. A goal has a title, priority (A-01), target date, outcome metric with unit and direction, baseline, target, and status `Active`, `Paused` or `Archived`. |

## Diagrams

A goal describes an outcome the owner measures over time.

![Set a goal — c4 context](diagrams/c4-context.png)

Angular presents the goals surface. The .NET host accesses `GoalRecord` through SQLite.

![Set a goal — c4 container](diagrams/c4-container.png)

`GoalHandler` coordinates the operations below.

![Set a goal — c4 component](diagrams/c4-component.png)

The handler uses `GoalRecord` facts to construct a typed page result.

![Set a goal — class](diagrams/class.png)

`Save` — validate range and priority.

![Set a goal — sequence save](diagrams/sequence-save.png)

`Transition` — check version and requested status.

![Set a goal — sequence transition](diagrams/sequence-transition.png)
