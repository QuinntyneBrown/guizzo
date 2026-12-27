# Prove core loop

## Overview

A proof run exercises a complete owner journey with fictional work. A fixture supplies predictable responses in place of a live service.

## Description

The Playwright `PageObject` drives `NextActionPage` and the other production screens. `ScenarioDriver` coordinates the isolated ASP.NET Core `TestHost`, fake Tutti registry and a disposable SQLite store. `FixtureRun` belongs to test infrastructure. The routes below are production entry points exercised by the harness.

The test host replaces time, Tutti transport and browser model before startup and rejects outbound network calls. Playwright page objects drive the normal Angular screens. Each run uses a new migrated store and a recorded fixture seed.

The restart case keeps the store and fake job registry. The example starts with 12 remaining and 2 reserved. The unrelated task fails check 1 and the 11-request task fails check 8. Only the 10-request regression fits. After replay a single job exists. Evidence acceptance leaves progress unchanged until a check-in. The test report lists contract version and gaps separately from automated passes.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Replay` | `POST /api/dispatch/confirm` | Verify one job and one settlement across restart | Another job or debit appears — fail replay assertion |
| `Exercise` | `GET /api/plan` | Verify window and dependency constraints | Any repeated debit or invalid placement — fail named adverse case |
| `Verify` | `GET /api/next` | Compare manual ranking and accessibility evidence | Unverified live behaviour — record named gap with fixture version |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-069` | `L1-016` | Tests use a controllable clock, deterministic Tutti contract fixtures, a fake `LanguageModel` and Playwright with page objects. They never use real work. |
| `L2-070` | `L1-016` | The brief's example runs end to end. |
| `L2-071` | `L1-016` | Each scenario in the brief's Proof section has a named end-to-end test. |
| `L2-072` | `L1-016` | Browser tests cover widths, input, themes, motion and the model. |
| `L2-073` | `L1-016` | Anything not verified live is recorded as a gap, including authenticated Tutti behaviour, real provider accounts, the real Prompt API and assistive technology. |

## Diagrams

A proof run exercises a complete owner journey with fictional work.

![Prove core loop — c4 context](diagrams/c4-context.png)

Angular presents the next action surface. The .NET host accesses `FixtureRun` through SQLite.

![Prove core loop — c4 container](diagrams/c4-container.png)

`ScenarioDriver` coordinates the operations below.

![Prove core loop — c4 component](diagrams/c4-component.png)

The test driver collects fixture facts for assertions outside the production interface.

![Prove core loop — class](diagrams/class.png)

`Replay` — confirm fitting task and restart after lost answer.

![Prove core loop — sequence replay](diagrams/sequence-replay.png)

`Exercise` — advance time across reset and inject faults.

![Prove core loop — sequence exercise](diagrams/sequence-exercise.png)

`Verify` — run input, model, theme and viewport matrix.

![Prove core loop — sequence verify](diagrams/sequence-verify.png)
