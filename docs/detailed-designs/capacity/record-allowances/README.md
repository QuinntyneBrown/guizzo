# Record allowances

## Overview

A window is one account allowance in one unit for one period. An observation is a dated balance or usage fact. Overlapping windows constrain the same task independently.

## Description

Angular `BalancePage` follows the [capacity mock](../../../mocks/pages/capacity/default.html). `BalanceClient` maps API replies to view state. ASP.NET Core `BalanceEndpoints` delegates to `BalanceHandler`. EF Core maps `Observation` in the local store.

The editor saves period, local reset rule, IANA zone, fixed renewal, currency and reserve alongside allowance. The handler indexes observations by window and time. The latest manual balance replaces earlier estimates.

Only subsequent usage adjusts that anchor. A calibration stores an owner ratio with source and destination units and an ID. Adjustments cite that ID. Provider blocks never change balances. Age uses the last balance confirmation and a configurable 24 h default.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Define` | `POST /api/windows` | Insert separate window and default zero reserve | Invalid field — reject with field name |
| `Observe` | `POST /api/windows/{id}/observations` | Append manual fact or linked estimate and fold ledger | No matching calibration — keep incomparable usage separate |
| `Refresh` | `GET /api/windows` | Return Current or Estimated with reserve | Missing or stale — block fit and request confirmation |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-012` | `L1-003` | A window has provider, account, label, unit (`requests`, `credits`, `tokens`, `percent`, `minutes` or `cost` with currency), allowance, reserve (A-13), period, reset instant, IANA time zone and whether it renews with a fixed allowance. One account can have overlapping windows, such as five-hour and weekly. Windows hold included capacity only. |
| `L2-013` | `L1-003` | Each observation stores provider, account, window, unit, value, source (`manual`, `tutti-run` or `estimate`), observed time and reset with zone. Authority is fixed: the owner's latest manual figure sets the balance; later run usage and calibration only adjust it as estimates; a Tutti limit signal only blocks. |
| `L2-014` | `L1-003` | Tutti supplies no balance, so the owner enters allowances, remaining figures, resets and reserves, and optionally calibrations from one unit to another. |
| `L2-015` | `L1-003` | A window is `Current`, `Estimated`, `Stale` or `Unknown`, as the integration contracts define. The freshness period defaults to 24 hours and is configurable. |

## Diagrams

A window is one account allowance in one unit for one period.

![Record allowances — c4 context](diagrams/c4-context.png)

Angular presents the capacity surface. The .NET host accesses `Observation` through SQLite.

![Record allowances — c4 container](diagrams/c4-container.png)

`BalanceHandler` coordinates the operations below.

![Record allowances — c4 component](diagrams/c4-component.png)

The handler uses `Observation` facts to construct a typed page result.

![Record allowances — class](diagrams/class.png)

`Define` — check units, amounts, zone and reset.

![Record allowances — sequence define](diagrams/sequence-define.png)

`Observe` — check source and unit conversion.

![Record allowances — sequence observe](diagrams/sequence-observe.png)

`Refresh` — compare age and period end with clock.

![Record allowances — sequence refresh](diagrams/sequence-refresh.png)
