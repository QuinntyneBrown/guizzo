# Save edits

## Overview

An edit starts from a version of a saved record. The owner keeps the draft during an outage or a conflict with a newer edit.

## Description

Angular `EditorPage` follows the [work item mock](../../../mocks/pages/work-item/default.html). `EditorClient` maps API replies to view state. ASP.NET Core `EditorEndpoints` delegates to `EditorHandler`. EF Core maps `EditVersion` in the local store.

Angular keeps draft values in memory and disables repeat submission while a save is pending. The API rejects oversized bodies with 413 and malformed or unknown fields with 400. Repository URLs pass a scheme allowlist and reject embedded credentials.

Parameterized filters treat text literally. The handler compares the submitted version in the update predicate. Zero affected rows yield a conflict containing current permitted fields. Unexpected failures return a reference ID. Logs omit prompts. Local assets and encoded text bindings keep third-party scripts and executable output outside the page.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Validate` | `PUT /api/work/{id}` | Pass allowed fields to versioned save | Oversized or unsafe input — return problem response before writes |
| `Save` | `PUT /api/work/{id}` | Commit change and increment revision | Concurrent edit — return 409 and current values |
| `Reload` | `GET /api/work/{id}` | Return data or first action | Offline or failed — retain draft and expose retry and last contact |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-053` | `L1-011` | The server validates every input and encodes every output. |
| `L2-054` | `L1-011` | Owner data leaves the device only in a confirmed or queued Tutti request. |
| `L2-057` | `L1-012` | Every view has loading, empty, error and offline states with a way forward. |
| `L2-058` | `L1-012` | A stale edit never silently overwrites a newer one. |

## Diagrams

An edit starts from a version of a saved record.

![Save edits — c4 context](diagrams/c4-context.png)

Angular presents the work item surface. The .NET host accesses `EditVersion` through SQLite.

![Save edits — c4 container](diagrams/c4-container.png)

`EditorHandler` coordinates the operations below.

![Save edits — c4 component](diagrams/c4-component.png)

The handler uses `EditVersion` facts to construct a typed page result.

![Save edits — class](diagrams/class.png)

`Validate` — check body size, schema and repository URL.

![Save edits — sequence validate](diagrams/sequence-validate.png)

`Save` — compare original and stored revision.

![Save edits — sequence save](diagrams/sequence-save.png)

`Reload` — resolve view state.

![Save edits — sequence reload](diagrams/sequence-reload.png)
