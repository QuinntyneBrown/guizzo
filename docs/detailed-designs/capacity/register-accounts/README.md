# Register accounts

## Overview

An account identifies the subscription the owner believes is signed in on the computer running Tutti, the external job runner. Tutti accepts an agent name without an account selector.

## Description

Angular `AccountPage` follows the [capacity mock](../../../mocks/pages/capacity/default.html). `AccountClient` maps API replies to view state. ASP.NET Core `AccountEndpoints` delegates to `AccountHandler`. EF Core maps `ProviderAccount` in the local store.

The profile catalogue seeds four names with no balance. Confirmation replaces the previous selection for that provider atomically. Each account owns separate window definitions and history. A capability map admits tokens and turns for Claude and Codex and estimated USD cost for Claude. Agy and Copilot reports leave these fields absent. No credential field crosses the form boundary.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Register` | `POST /api/accounts` | Insert account without balance | Unknown profile — return allowed names |
| `Confirm` | `PUT /api/accounts/{id}/confirmation` | Replace confirmed account and invalidate plan | Account removed — request selection |
| `Describe` | `GET /api/accounts/profiles` | Label source and estimated cost | Unsupported measurement — return not reported |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-011` | `L1-003` | Guizzo knows four profiles: `claude`, `codex`, `agy` and `copilot`. Each has any number of owner-named accounts or plans. Guizzo stores no provider credential. |
| `L2-017` | `L1-003` | Guizzo shows only what a provider reports: `claude` gives tokens, turns and an estimated cost; `codex` gives tokens and turns; `agy` and `copilot` give neither. None gives balances, windows, plan, account or model. |

## Diagrams

An account identifies the subscription the owner believes is signed in on the computer running Tutti, the external job runner.

![Register accounts — c4 context](diagrams/c4-context.png)

Angular presents the capacity surface. The .NET host accesses `ProviderAccount` through SQLite.

![Register accounts — c4 container](diagrams/c4-container.png)

`AccountHandler` coordinates the operations below.

![Register accounts — c4 component](diagrams/c4-component.png)

The handler uses `ProviderAccount` facts to construct a typed page result.

![Register accounts — class](diagrams/class.png)

`Register` — resolve provider and owner label.

![Register accounts — sequence register](diagrams/sequence-register.png)

`Confirm` — match selected provider.

![Register accounts — sequence confirm](diagrams/sequence-confirm.png)

`Describe` — map supported run fields.

![Register accounts — sequence describe](diagrams/sequence-describe.png)
