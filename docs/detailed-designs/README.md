# Guizzo detailed designs

Guizzo helps one builder choose the next task, see the goal it advances and decide which subscription has room before reset. These are proposed implementation designs for [milestone M7](../issues/001-guizzo.md). Product completion remains at the levels in [journeys](../journeys.md).

## Follow one decision

1. [Set a goal](roadmap/set-a-goal/README.md) and [prepare work](roadmap/prepare-work/README.md). The task carries a contribution, checks and an estimate for each proposed provider.
2. [Record allowances](capacity/record-allowances/README.md). With 12 requests remaining, no holds and 2 kept back, the planner has room for 10.
3. [Rank work](planning/rank-work/README.md). The unrelated one-request item fails the goal check. The eleven-request item fails the window check. The ten-request regression reaches [the home card](planning/explain-next-action/README.md).
4. [Confirm the preview](execution/approve-dispatch/README.md). The reservation consumes the ten available requests. If the response disappears, [recovery](execution/recover-dispatch/README.md) follows the original attempt.
5. [Settle usage](capacity/settle-usage/README.md) when the job finishes. [Accept evidence](roadmap/accept-evidence/README.md) to close the task. Only a [metric check-in](roadmap/record-progress/README.md) moves goal progress.

## Feature index

The [journey map](../specs/journey-coverage.md) supplies the journey references. Shared rules apply across the surfaces that use them. Each feature quotes the [L2 statements](../specs/L2.md) with their [L1 parents](../specs/L1.md). The specifications retain the acceptance criteria and status.

| Subsystem | Feature | Journeys | Requirements |
| --- | --- | --- | --- |
| Assistance | [Download model](assistance/download-model/README.md) | J24 | L2-045 |
| Assistance | [Apply proposal](assistance/apply-proposal/README.md) | J18 | L2-046, L2-047, L2-048 |
| Capacity | [Register accounts](capacity/register-accounts/README.md) | J03 | L2-011, L2-017 |
| Capacity | [Record allowances](capacity/record-allowances/README.md) | J03, J23 | L2-012, L2-013, L2-014, L2-015 |
| Capacity | [Renew windows](capacity/renew-windows/README.md) | J11 | L2-016, L2-059 |
| Capacity | [Forecast usage](capacity/forecast-usage/README.md) | J11 | L2-019, L2-028 |
| Capacity | [Settle usage](capacity/settle-usage/README.md) | J06 | L2-018 |
| Execution | [Connect Tutti](execution/connect-tutti/README.md) | J21, J22 | L2-036, L2-052 |
| Execution | [Approve dispatch](execution/approve-dispatch/README.md) | J05, J08 | L2-030, L2-031, L2-034, L2-037, L2-038 |
| Execution | [Run queue](execution/run-queue/README.md) | J17 | L2-032 |
| Execution | [Recover dispatch](execution/recover-dispatch/README.md) | J05, J08 | L2-038, L2-039, L2-056 |
| Execution | [Follow job](execution/follow-job/README.md) | J06 | L2-040, L2-042 |
| Execution | [Control jobs](execution/control-jobs/README.md) | J09 | L2-033, L2-041 |
| Execution | [Start workflow](execution/start-workflow/README.md) | J19 | L2-043 |
| Execution | [Inspect history](execution/inspect-history/README.md) | J25 | L2-044 |
| Planning | [Rank work](planning/rank-work/README.md) | J04, J23 | L2-020, L2-021, L2-022, L2-023 |
| Planning | [Explain next action](planning/explain-next-action/README.md) | J04 | L2-007, L2-008, L2-010, L2-025 |
| Planning | [Override suggestion](planning/override-suggestion/README.md) | J10 | L2-009 |
| Planning | [Simulate changes](planning/simulate-changes/README.md) | J16 | L2-024 |
| Review | [Measure alignment](review/measure-alignment/README.md) | J13 | L2-026, L2-027, L2-029 |
| Review | [Review week](review/review-week/README.md) | J12 | L2-049, L2-050 |
| Roadmap | [Set a goal](roadmap/set-a-goal/README.md) | J01 | L2-001 |
| Roadmap | [Record progress](roadmap/record-progress/README.md) | J07 | L2-002 |
| Roadmap | [Link an idea](roadmap/link-an-idea/README.md) | J02, J14 | L2-003 |
| Roadmap | [Prepare work](roadmap/prepare-work/README.md) | J02 | L2-004, L2-005 |
| Roadmap | [Organize work](roadmap/organize-work/README.md) | J15 | L2-006 |
| Roadmap | [Accept evidence](roadmap/accept-evidence/README.md) | J07 | L2-035 |
| Verification | [Prove core loop](verification/prove-core-loop/README.md) | All | L2-069, L2-070, L2-071, L2-072, L2-073 |
| Workspace | [Sign in](workspace/sign-in/README.md) | J22 | L2-051, L2-052 |
| Workspace | [Start Guizzo](workspace/start-guizzo/README.md) | J20 | L2-055, L2-067, L2-068 |
| Workspace | [Save edits](workspace/save-edits/README.md) | All | L2-053, L2-054, L2-057, L2-058 |
| Workspace | [Adapt workspace](workspace/adapt-workspace/README.md) | J23 | L2-060, L2-061, L2-062, L2-063, L2-064, L2-065, L2-066 |

## Runtime and boundaries

**Angular** serves one application from the same origin as the API. A feature page in a diagram represents a route or a panel within a shared screen. The jobs screen hosts monitoring, recovery, settlement and history. Each feature owns a typed client, local draft state and a projection of the last server revision. A revision event invalidates that projection. Reconnection reloads the latest snapshot before resuming events.

The [mock catalogue](../mocks/README.md) defines the screens. The [design system](../design-system/README.md) supplies components and [tokens](../design-system/tokens/tokens.css). Angular components use standalone declarations, separate `.ts`, `.html` and `.scss` files and BEM classes. The root build checks template and style references and rejects inline markup, inline styles and utility CSS frameworks.

**ASP.NET Core** serves local assets and groups endpoints by feature. A single .NET host also runs `PlannerWorker` as a `BackgroundService`. The API and worker invoke the same C# handlers. Shared routes in feature tables describe stages of a single request. For example, `PUT /api/work/{id}` validates input, checks the edit version and runs the work transition in one handler pipeline. Each command uses a fresh dependency injection scope. The worker creates a scope per pass.

**Local data** uses the proposed SQLite store and EF Core versioned migrations. The single-owner workload permits serialized writes. Network waits occur outside write transactions. A deployment with multiple writers would require a fresh concurrency review. All times originate from an injected `TimeProvider`. Instants persist as UTC and recurrence rules retain the IANA zone. Amounts use exact decimal arithmetic, with units and currency carried separately. Unknown amounts stay null.

| Boundary | Persistent identity and invariant |
| --- | --- |
| Roadmap | Workspace-scoped IDs and foreign keys connect goal, milestone, feature and item. Idea and work views share an item key. A unique predecessor pair prevents repeated edges. |
| Planning | A transaction that changes input facts increments the workspace revision. The planner reads a consistent snapshot, calculates outside the write lock and publishes only if the revision still matches. |
| Capacity | An account owns window definitions. A definition and start instant identify one period. Observations append in order. A dispatch and original period identify one reservation and at most one settlement. |
| Execution | The immutable envelope stores destination, client identity, key, bytes and approval revision. A unique job link prevents duplicate settlement. Each transition appends an audit entry in its transaction. |
| Review | An acceptance snapshot preserves effort and goal state. Check-ins have their own times. Corrections append facts and invalidate affected review projections. |

**HTTP contracts** use JSON, opaque IDs and explicit versions. A successful read includes the source revision. A failed write returns a problem body with a reference ID and field errors where applicable. Stale writes return 409 with a safe current projection. The server maps entities to allowlisted response fields. Class views show selected domain fields. They do not define serialization of internal database records.

**Scheduling** uses durable dirty revisions and due instants for resets, deferrals, freshness, queue expiry and retries. Startup reconciles open dispatches before enabling sends. A short write transaction claims the pass with a lease generation. Each claim checks the current generation, policy, input versions and open-attempt uniqueness. An expired worker cannot commit a stale result. A new worker treats an interrupted send as uncertain. It follows the [Tutti contract](../integration-contracts.md) before taking further action.

The owner approves exact job facts before either path sends. A manual confirmation authorizes one immediate attempt. Preapproval stores that same reviewed envelope for later queue selection without sending. Enabling a queue grants no item approval. The final sender serializes its stop check and start of transmission with the stop action. A changed preview returns to review before a first send. Once transmission may have occurred, recovery retains the hold and original bytes.

## Verification and open decisions

The proposed ATDD suites run through `npm test` as the corresponding product code arrives. Each test names its L2 identifiers. The [proof design](verification/prove-core-loop/README.md) covers the controllable clock, fake services and browser journeys. The root suite also builds the product and runs local browser journeys. See the root README for the evidence report.

- The A-07 fixture contains 20 goals, 1,000 work items, 16 windows and 10,000 history entries. The performance checks measure the 95th percentile across 100 reads against 500 ms, recalculation against 2 s and cold home display against 2.5 s.
- The interface matrix covers 360, 768 and 1280 px, both themes, keyboard, touch, reduced motion and model presence. The next action stays above the fold at 360 × 640 and 1280 × 720. Contrast thresholds are 4.5:1 for ordinary text and 3:1 for large text, controls and focus indicators.
- The fit comparison across unlike units without calibration and the source of duration estimates for slip forecasts remain `<TO SUPPLY>`. Missing data stays unknown. No conversion from effort points to time is assumed.
- Authenticated Tutti operations, real provider reporting, real browser model behaviour, assistive technology and production performance remain unverified. The [contract record](../integration-contracts.md) describes the checked version and current evidence.

## Diagram maintenance

Each feature keeps PlantUML sources beside inline PNGs. PlantUML 1.2025.4 with its bundled C4 library rendered this set locally. The following PowerShell command refreshes the images from the repository root.

```powershell
java -jar $env:PLANTUML_JAR -charset UTF-8 -failfast2 -tpng "docs/detailed-designs/**/diagrams/*.puml"
```
