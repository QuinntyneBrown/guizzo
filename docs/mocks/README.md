# Guizzo mocks

Static HTML mocks of every screen and dialog in the
[design](../designs.md), in every state. They are pictures of the interface, not
the app: nothing is saved, calculated or sent.

## Open them

Open [index.html](index.html) from disk in a browser. No server, install or
network is needed. Every mock has a bar at the bottom with its other states, a
theme toggle and a way back to the index.

- `?theme=light` or `?theme=dark` forces a theme; without it the system setting
  applies.
- `?chrome=0` hides the bar and shows the product alone.

Start at [first run](pages/welcome/default.html) or the
[next action](pages/next-action/default.html). Buttons and links move as the
design prototype does.

| Keys | Do |
| --- | --- |
| Tab, Shift+Tab | Move; inside a dialog, focus stays in it |
| Enter, Space | Activate |
| Escape | Close a dialog or the More menu |

## Cast and clock

One builder, Mira (`mira-dev`), and the repository `mira-dev/ledgerly`. Goals:
Ship Ledgerly 1.0, Make onboarding self-serve, Grow the newsletter. Providers:
OpenAI Codex, Claude Code, GitHub Copilot, Google Antigravity. It is Sunday
27 December 2026, 14:10, Europe/Rome. All of it is invented sample data.

## Files

| Path | Contents |
| --- | --- |
| `pages/<id>/<state>.html` | One page state |
| `dialogs/<id>/<state>.html` | One dialog state over its page |
| `assets/tokens.css` | Colours, type, radius and motion, from [tokens.json](../assets/tokens.json) |
| `assets/ui.css`, `assets/mock.js` | Components and the little behaviour static HTML can't express |
| `assets/fonts/` | The two brand fonts, SIL Open Font License, licences beside them |
| `manifest.json` | Screens, states, design states and requirement IDs |

The HTML is the source; edit it directly. The design has no toast or other
notification: messages are part of page states.

`default` is the design's ordinary state and `error` its `offline` state (on
Assist, `checkFailed`; on Welcome, `sampleFailed`; on Sign in, `wrong`).
[manifest.json](manifest.json) names the design state behind every file.

## Where the mocks go beyond the design

- The design draws no busy dialog, and invalid input in only four. The other
  `busy` and `invalid` dialog states are derived from its button and field
  patterns and await the owner's review.
- Plan grouping by date and by goal are files (`by-date`, `by-goal`); in the
  design they are a control on the plan.
- A link lands on the state that fits where it came from, such as Jobs' "Review
  evidence" opening the work item in review rather than ready.
- Icon-only and repeated buttons have fuller accessible names.

## Journey coverage

Each [journey](../journeys.md) and the mocks that show it.

| Journey | Mocks, in order |
| --- | --- |
| J01 Set a goal | [goal-form/default](dialogs/goal-form/default.html), [goal-form/invalid](dialogs/goal-form/invalid.html), [goals/saved](pages/goals/saved.html), [goals/detail](pages/goals/detail.html) |
| J02 Prepare goal work | [new-work/default](dialogs/new-work/default.html), [milestones/default](dialogs/milestones/default.html), [work-item/draft](pages/work-item/draft.html), [work-item/missing](pages/work-item/missing.html), [edit-work/default](dialogs/edit-work/default.html), [approve-work/default](dialogs/approve-work/default.html) |
| J03 Record subscription capacity | [capacity/empty](pages/capacity/empty.html), [add-window/default](dialogs/add-window/default.html), [add-window/invalid](dialogs/add-window/invalid.html), [update-remaining/default](dialogs/update-remaining/default.html), [capacity/default](pages/capacity/default.html) |
| J04 Get the next action | [next-action/default](pages/next-action/default.html), [next-action/approval](pages/next-action/approval.html), [next-action/no-fit](pages/next-action/no-fit.html), [next-action/empty](pages/next-action/empty.html) |
| J05 Approve and dispatch | [approve-work/default](dialogs/approve-work/default.html), [send-preview/default](pages/send-preview/default.html), [send-preview/sending](pages/send-preview/sending.html), [send-preview/sent](pages/send-preview/sent.html), [send-preview/refused](pages/send-preview/refused.html) |
| J06 Follow a job | [jobs/queued](pages/jobs/queued.html), [jobs/running](pages/jobs/running.html), [jobs/waiting-limit](pages/jobs/waiting-limit.html), [jobs/no-usage](pages/jobs/no-usage.html) |
| J07 Confirm the outcome | [work-item/review](pages/work-item/review.html), [work-item/close-refused](pages/work-item/close-refused.html), [work-item/closed](pages/work-item/closed.html), [check-in/default](dialogs/check-in/default.html), [goals/checkin-saved](pages/goals/checkin-saved.html) |
| J08 Recover a dispatch | [jobs/outage](pages/jobs/outage.html), [jobs/ambiguous](pages/jobs/ambiguous.html), [resolve-dispatch/default](dialogs/resolve-dispatch/default.html), [jobs/unknown-job](pages/jobs/unknown-job.html), [send-preview/duplicate](pages/send-preview/duplicate.html) |
| J09 Stop, cancel or retry | [stop-dispatch/default](dialogs/stop-dispatch/default.html), [jobs/stopped](pages/jobs/stopped.html), [cancel-job/default](dialogs/cancel-job/default.html), [jobs/cancelling](pages/jobs/cancelling.html), [retry-dispatch/default](dialogs/retry-dispatch/default.html) |
| J10 Overrule a suggestion | [pin-work/default](dialogs/pin-work/default.html), [next-action/pinned](pages/next-action/pinned.html), [next-action/pin-blocked](pages/next-action/pin-blocked.html), [defer-work/default](dialogs/defer-work/default.html), [decline-suggestion/default](dialogs/decline-suggestion/default.html), [next-action/declined](pages/next-action/declined.html) |
| J11 Use expiring capacity | [capacity/default](pages/capacity/default.html), [capacity/reset](pages/capacity/reset.html), [window-history/default](dialogs/window-history/default.html), [next-action/default](pages/next-action/default.html) |
| J12 Review the week | [weekly-review/default](pages/weekly-review/default.html), [commit-week/default](dialogs/commit-week/default.html), [weekly-review/committed](pages/weekly-review/committed.html) |
| J13 Check alignment and drift | [measures/default](dialogs/measures/default.html), [weekly-review/no-drift](pages/weekly-review/no-drift.html), [weekly-review/default](pages/weekly-review/default.html), [goals/detail](pages/goals/detail.html) |
| J14 Capture an idea | [inbox/default](pages/inbox/default.html), [inbox/captured](pages/inbox/captured.html), [link-idea/default](dialogs/link-idea/default.html) |
| J15 Plan the roadmap | [plan/default](pages/plan/default.html), [plan/list](pages/plan/list.html), [work-filters/default](dialogs/work-filters/default.html), [plan/filtered](pages/plan/filtered.html), [plan/reordered](pages/plan/reordered.html) |
| J16 Simulate the plan | [what-if/default](pages/what-if/default.html), [what-if/applied](pages/what-if/applied.html), [what-if/broken](pages/what-if/broken.html) |
| J17 Run a rolling queue | [enable-queue/default](dialogs/enable-queue/default.html), [enable-queue/invalid](dialogs/enable-queue/invalid.html), [queue/on](pages/queue/on.html), [queue/limit](pages/queue/limit.html), [queue/expired](pages/queue/expired.html) |
| J18 Draft with on-device model | [assist/diff](pages/assist/diff.html), [assist/critique](pages/assist/critique.html), [assist/prompt-diff](pages/assist/prompt-diff.html), [assist/applied](pages/assist/applied.html), [assist/undone](pages/assist/undone.html) |
| J19 Start a saved workflow | [queue/workflows](pages/queue/workflows.html), [start-workflow/default](dialogs/start-workflow/default.html), [queue/run-paused](pages/queue/run-paused.html) |
| J20 Start Guizzo | [welcome/default](pages/welcome/default.html), [welcome/loading](pages/welcome/loading.html), [next-action/sample](pages/next-action/sample.html) |
| J21 Connect Tutti | [settings/testing](pages/settings/testing.html), [settings/connected](pages/settings/connected.html), [settings/cert-failed](pages/settings/cert-failed.html), [replace-token/default](dialogs/replace-token/default.html) |
| J22 Sign in from another device | [settings/network-invalid](pages/settings/network-invalid.html), [settings/network-on](pages/settings/network-on.html), [sign-in/default](pages/sign-in/default.html), [sign-in/error](pages/sign-in/error.html), [sign-in/delayed](pages/sign-in/delayed.html), [sign-in/expired](pages/sign-in/expired.html) |
| J23 Set limits and preferences | [settings/default](pages/settings/default.html), [settings/invalid](pages/settings/invalid.html) |
| J24 Set up on-device model | [assist/downloadable](pages/assist/downloadable.html), [assist/downloading](pages/assist/downloading.html), [assist/download-failed](pages/assist/download-failed.html), [assist/unsupported](pages/assist/unsupported.html) |
| J25 Inspect dispatch history | [dispatch-history/default](dialogs/dispatch-history/default.html) |

## Open questions

- There is no page for an unknown address, a forbidden request or a server error
  outside Jobs. The design has none, so none was invented.
- Should the derived `busy` and `invalid` dialog states be added to the Magic
  Patterns design?

## Checks

`npm test` checks that every designed state has a mock, the mocks are well
formed and reachable, and every journey is mapped; Playwright opens every mock at
360, 768 and 1280 px in light and dark for sideways scrolling, runs axe and
drives keyboard journeys. `MOCKS_FULL=1 npm test` runs axe at every width and
theme; by default it covers every mock in light at 360 px and dark at 1280 px.
The coverage matrix below and the index are regenerated with:

```sh
python .claude/skills/writing-html-mocks/scripts/check_mocks.py docs/mocks --write
```

Not checked: a screen reader, a touch device, 200% text, a 320 px width and
browsers other than Chromium.

## Coverage

<!-- coverage:start -->

Legend: ✅ mock exists · ➖ not applicable (reason in manifest) · ❌ missing

### Pages

| Screen | default | loading | empty | error | sample | approval | pinned | pin-blocked | deferred | declined | updated | planner-failed | stale | no-fit | outage | sending | sent | duplicate | refused | too-large | no-tutti | queued | waiting-limit | waiting-sign-in | waiting-agent | waiting-busy | waiting-computer | approval-lapsed | running | cancelling | cancelled | succeeded | substituted | no-usage | failed | ambiguous | unknown-job | auth-stopped | defect | rate-limited | rejected | already-finished | stream-reset | substitute-offer | across-reset | server-error | stopped | detail | saved | checkin-saved | archived | paused | list | by-date | by-goal | paged | reordered | filtered | no-matches | milestone-removed | draft | missing | unapproved | approval-removed | review | close-refused | closed | reset | blocked | captured | linked | not-saved | start | applied | broken | on | limit | expired | workflows | run-paused | unsupported | downloadable | downloading | download-failed | download-cancelled | generating | aborted | diff | critique | prompt-diff | undone | invalid-answer | too-long | no-outcome | no-drift | revised | committed | testing | connected | token-failed | cert-failed | host-failed | network-invalid | network-on | invalid | delayed | system | Requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Next action (`next-action`) | [✅](pages/next-action/default.html) | [✅](pages/next-action/loading.html) | [✅](pages/next-action/empty.html) | [✅](pages/next-action/error.html) | [✅](pages/next-action/sample.html) | [✅](pages/next-action/approval.html) | [✅](pages/next-action/pinned.html) | [✅](pages/next-action/pin-blocked.html) | [✅](pages/next-action/deferred.html) | [✅](pages/next-action/declined.html) | [✅](pages/next-action/updated.html) | [✅](pages/next-action/planner-failed.html) | [✅](pages/next-action/stale.html) | [✅](pages/next-action/no-fit.html) | [✅](pages/next-action/outage.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-007`, `L2-008`, `L2-009`, `L2-010`, `L2-015`, `L2-020`, `L2-021`, `L2-022`, `L2-023`, `L2-025`, `L2-056`, `L2-062`, `L2-065`, `L2-070` |
| Review before sending (`send-preview`) | [✅](pages/send-preview/default.html) | [✅](pages/send-preview/loading.html) | ➖ | [✅](pages/send-preview/error.html) | [✅](pages/send-preview/sample.html) |  |  |  |  |  |  |  |  |  |  | [✅](pages/send-preview/sending.html) | [✅](pages/send-preview/sent.html) | [✅](pages/send-preview/duplicate.html) | [✅](pages/send-preview/refused.html) | [✅](pages/send-preview/too-large.html) | [✅](pages/send-preview/no-tutti.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-020`, `L2-021`, `L2-030`, `L2-031`, `L2-037`, `L2-038`, `L2-057`, `L2-068`, `L2-070` |
| Jobs (`jobs`) | [✅](pages/jobs/default.html) | [✅](pages/jobs/loading.html) | [✅](pages/jobs/empty.html) | [✅](pages/jobs/error.html) |  |  |  |  |  |  |  |  |  |  | [✅](pages/jobs/outage.html) |  |  |  |  |  |  | [✅](pages/jobs/queued.html) | [✅](pages/jobs/waiting-limit.html) | [✅](pages/jobs/waiting-sign-in.html) | [✅](pages/jobs/waiting-agent.html) | [✅](pages/jobs/waiting-busy.html) | [✅](pages/jobs/waiting-computer.html) | [✅](pages/jobs/approval-lapsed.html) | [✅](pages/jobs/running.html) | [✅](pages/jobs/cancelling.html) | [✅](pages/jobs/cancelled.html) | [✅](pages/jobs/succeeded.html) | [✅](pages/jobs/substituted.html) | [✅](pages/jobs/no-usage.html) | [✅](pages/jobs/failed.html) | [✅](pages/jobs/ambiguous.html) | [✅](pages/jobs/unknown-job.html) | [✅](pages/jobs/auth-stopped.html) | [✅](pages/jobs/defect.html) | [✅](pages/jobs/rate-limited.html) | [✅](pages/jobs/rejected.html) | [✅](pages/jobs/already-finished.html) | [✅](pages/jobs/stream-reset.html) | [✅](pages/jobs/substitute-offer.html) | [✅](pages/jobs/across-reset.html) | [✅](pages/jobs/server-error.html) | [✅](pages/jobs/stopped.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-016`, `L2-018`, `L2-034`, `L2-038`, `L2-039`, `L2-040`, `L2-041`, `L2-042`, `L2-053`, `L2-057`, `L2-063` |
| Goals (`goals`) | [✅](pages/goals/default.html) | [✅](pages/goals/loading.html) | [✅](pages/goals/empty.html) | [✅](pages/goals/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/goals/detail.html) | [✅](pages/goals/saved.html) | [✅](pages/goals/checkin-saved.html) | [✅](pages/goals/archived.html) | [✅](pages/goals/paused.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-001`, `L2-002`, `L2-026`, `L2-057` |
| Plan (`plan`) | [✅](pages/plan/default.html) | [✅](pages/plan/loading.html) | [✅](pages/plan/empty.html) | [✅](pages/plan/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/plan/saved.html) |  |  |  | [✅](pages/plan/list.html) | [✅](pages/plan/by-date.html) | [✅](pages/plan/by-goal.html) | [✅](pages/plan/paged.html) | [✅](pages/plan/reordered.html) | [✅](pages/plan/filtered.html) | [✅](pages/plan/no-matches.html) | [✅](pages/plan/milestone-removed.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-006`, `L2-060`, `L2-062`, `L2-065` |
| Work item (`work-item`) | [✅](pages/work-item/default.html) | [✅](pages/work-item/loading.html) | ➖ | [✅](pages/work-item/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/work-item/draft.html) | [✅](pages/work-item/missing.html) | [✅](pages/work-item/unapproved.html) | [✅](pages/work-item/approval-removed.html) | [✅](pages/work-item/review.html) | [✅](pages/work-item/close-refused.html) | [✅](pages/work-item/closed.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-004`, `L2-030`, `L2-035`, `L2-070` |
| Capacity (`capacity`) | [✅](pages/capacity/default.html) | [✅](pages/capacity/loading.html) | [✅](pages/capacity/empty.html) | [✅](pages/capacity/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/capacity/saved.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/capacity/reset.html) | [✅](pages/capacity/blocked.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-011`, `L2-012`, `L2-013`, `L2-014`, `L2-015`, `L2-016`, `L2-017`, `L2-019`, `L2-025`, `L2-059` |
| Inbox (`inbox`) | [✅](pages/inbox/default.html) | [✅](pages/inbox/loading.html) | [✅](pages/inbox/empty.html) | [✅](pages/inbox/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/inbox/captured.html) | [✅](pages/inbox/linked.html) | [✅](pages/inbox/not-saved.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-003` |
| What if (`what-if`) | [✅](pages/what-if/default.html) | [✅](pages/what-if/loading.html) | [✅](pages/what-if/empty.html) | [✅](pages/what-if/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/what-if/start.html) | [✅](pages/what-if/applied.html) | [✅](pages/what-if/broken.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-024` |
| Queue and workflows (`queue`) | [✅](pages/queue/default.html) | [✅](pages/queue/loading.html) | [✅](pages/queue/empty.html) | [✅](pages/queue/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/queue/stopped.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/queue/on.html) | [✅](pages/queue/limit.html) | [✅](pages/queue/expired.html) | [✅](pages/queue/workflows.html) | [✅](pages/queue/run-paused.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-032`, `L2-043` |
| Assist on this device (`assist`) | [✅](pages/assist/default.html) | ➖ | ➖ | [✅](pages/assist/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/assist/rejected.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/assist/applied.html) |  |  |  |  |  |  | [✅](pages/assist/unsupported.html) | [✅](pages/assist/downloadable.html) | [✅](pages/assist/downloading.html) | [✅](pages/assist/download-failed.html) | [✅](pages/assist/download-cancelled.html) | [✅](pages/assist/generating.html) | [✅](pages/assist/aborted.html) | [✅](pages/assist/diff.html) | [✅](pages/assist/critique.html) | [✅](pages/assist/prompt-diff.html) | [✅](pages/assist/undone.html) | [✅](pages/assist/invalid-answer.html) | [✅](pages/assist/too-long.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-045`, `L2-046`, `L2-047`, `L2-048`, `L2-066` |
| Weekly review (`weekly-review`) | [✅](pages/weekly-review/default.html) | [✅](pages/weekly-review/loading.html) | [✅](pages/weekly-review/empty.html) | [✅](pages/weekly-review/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/weekly-review/no-outcome.html) | [✅](pages/weekly-review/no-drift.html) | [✅](pages/weekly-review/revised.html) | [✅](pages/weekly-review/committed.html) |  |  |  |  |  |  |  |  |  |  | `L2-026`, `L2-027`, `L2-028`, `L2-029`, `L2-049`, `L2-050`, `L2-063` |
| Settings (`settings`) | [✅](pages/settings/default.html) | [✅](pages/settings/loading.html) | ➖ | [✅](pages/settings/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/settings/no-tutti.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/settings/saved.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/settings/testing.html) | [✅](pages/settings/connected.html) | [✅](pages/settings/token-failed.html) | [✅](pages/settings/cert-failed.html) | [✅](pages/settings/host-failed.html) | [✅](pages/settings/network-invalid.html) | [✅](pages/settings/network-on.html) | [✅](pages/settings/invalid.html) |  |  | `L2-036`, `L2-039`, `L2-051`, `L2-059`, `L2-061` |
| Welcome (`welcome`) | [✅](pages/welcome/default.html) | [✅](pages/welcome/loading.html) | ➖ | [✅](pages/welcome/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-068` |
| Sign in (`sign-in`) | [✅](pages/sign-in/default.html) | [✅](pages/sign-in/loading.html) | ➖ | [✅](pages/sign-in/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/sign-in/expired.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/sign-in/delayed.html) |  | `L2-051` |
| Brand and system (`brand`) | [✅](pages/brand/default.html) | ➖ | ➖ | ➖ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/brand/system.html) | `L2-061`, `L2-064` |

### Dialogs

| Screen | default | busy | invalid | refused | edit | cycle | Requirements |
|---|---|---|---|---|---|---|---|
| Choose what comes next (`pin-work`) | [✅](dialogs/pin-work/default.html) | ➖ | ➖ |  |  |  | `L2-009` |
| Defer work (`defer-work`) | [✅](dialogs/defer-work/default.html) | [✅](dialogs/defer-work/busy.html) | [✅](dialogs/defer-work/invalid.html) |  |  |  |  |
| Decline suggestion (`decline-suggestion`) | [✅](dialogs/decline-suggestion/default.html) | [✅](dialogs/decline-suggestion/busy.html) | ➖ |  |  |  |  |
| Cancel job (`cancel-job`) | [✅](dialogs/cancel-job/default.html) | [✅](dialogs/cancel-job/busy.html) | ➖ |  |  |  | `L2-033` |
| Stop dispatch (`stop-dispatch`) | [✅](dialogs/stop-dispatch/default.html) | [✅](dialogs/stop-dispatch/busy.html) | ➖ |  |  |  | `L2-033` |
| Retry dispatch (`retry-dispatch`) | [✅](dialogs/retry-dispatch/default.html) | [✅](dialogs/retry-dispatch/busy.html) | ➖ | [✅](dialogs/retry-dispatch/refused.html) |  |  | `L2-033` |
| Decide what happened (`resolve-dispatch`) | [✅](dialogs/resolve-dispatch/default.html) | [✅](dialogs/resolve-dispatch/busy.html) | [✅](dialogs/resolve-dispatch/invalid.html) |  |  |  |  |
| Dispatch history (`dispatch-history`) | [✅](dialogs/dispatch-history/default.html) | ➖ | ➖ |  |  |  | `L2-018`, `L2-044` |
| New or edit goal (`goal-form`) | [✅](dialogs/goal-form/default.html) | [✅](dialogs/goal-form/busy.html) | [✅](dialogs/goal-form/invalid.html) |  | [✅](dialogs/goal-form/edit.html) |  | `L2-001`, `L2-064`, `L2-065` |
| Record a check-in (`check-in`) | [✅](dialogs/check-in/default.html) | [✅](dialogs/check-in/busy.html) | [✅](dialogs/check-in/invalid.html) |  |  |  | `L2-002` |
| Archive goal (`archive-goal`) | [✅](dialogs/archive-goal/default.html) | [✅](dialogs/archive-goal/busy.html) | ➖ |  |  |  | `L2-001` |
| Conflicting edit (`goal-conflict`) | [✅](dialogs/goal-conflict/default.html) | [✅](dialogs/goal-conflict/busy.html) | ➖ |  |  |  | `L2-058` |
| Milestones and features (`milestones`) | [✅](dialogs/milestones/default.html) | ➖ | ➖ |  |  |  | `L2-003` |
| Milestone (`milestone-form`) | [✅](dialogs/milestone-form/default.html) | [✅](dialogs/milestone-form/busy.html) | [✅](dialogs/milestone-form/invalid.html) |  |  |  | `L2-003` |
| Feature (`feature-form`) | [✅](dialogs/feature-form/default.html) | [✅](dialogs/feature-form/busy.html) | [✅](dialogs/feature-form/invalid.html) |  |  |  | `L2-003` |
| Filter work (`work-filters`) | [✅](dialogs/work-filters/default.html) | ➖ | ➖ |  |  |  |  |
| Add work (`new-work`) | [✅](dialogs/new-work/default.html) | [✅](dialogs/new-work/busy.html) | [✅](dialogs/new-work/invalid.html) |  |  |  |  |
| Remove milestone (`remove-milestone`) | [✅](dialogs/remove-milestone/default.html) | [✅](dialogs/remove-milestone/busy.html) | ➖ |  |  |  | `L2-003` |
| Edit work item (`edit-work`) | [✅](dialogs/edit-work/default.html) | [✅](dialogs/edit-work/busy.html) | [✅](dialogs/edit-work/invalid.html) |  |  | [✅](dialogs/edit-work/cycle.html) | `L2-005`, `L2-053` |
| Approve work (`approve-work`) | [✅](dialogs/approve-work/default.html) | [✅](dialogs/approve-work/busy.html) | ➖ |  |  |  | `L2-030` |
| Add an allowance window (`add-window`) | [✅](dialogs/add-window/default.html) | [✅](dialogs/add-window/busy.html) | [✅](dialogs/add-window/invalid.html) |  |  |  | `L2-012` |
| Update remaining (`update-remaining`) | [✅](dialogs/update-remaining/default.html) | [✅](dialogs/update-remaining/busy.html) | [✅](dialogs/update-remaining/invalid.html) |  |  |  | `L2-014` |
| Signed-in account (`confirm-account`) | [✅](dialogs/confirm-account/default.html) | [✅](dialogs/confirm-account/busy.html) | ➖ |  |  |  | `L2-011` |
| Add a calibration (`calibration`) | [✅](dialogs/calibration/default.html) | [✅](dialogs/calibration/busy.html) | [✅](dialogs/calibration/invalid.html) |  |  |  | `L2-014` |
| Window history (`window-history`) | [✅](dialogs/window-history/default.html) | ➖ | ➖ |  |  |  | `L2-019`, `L2-028` |
| Turn idea into work (`link-idea`) | [✅](dialogs/link-idea/default.html) | [✅](dialogs/link-idea/busy.html) | [✅](dialogs/link-idea/invalid.html) |  |  |  | `L2-003` |
| Turn on the rolling queue (`enable-queue`) | [✅](dialogs/enable-queue/default.html) | [✅](dialogs/enable-queue/busy.html) | [✅](dialogs/enable-queue/invalid.html) |  |  |  | `L2-032` |
| Start workflow (`start-workflow`) | [✅](dialogs/start-workflow/default.html) | [✅](dialogs/start-workflow/busy.html) | [✅](dialogs/start-workflow/invalid.html) |  |  |  | `L2-043` |
| Commit next week (`commit-week`) | [✅](dialogs/commit-week/default.html) | [✅](dialogs/commit-week/busy.html) | ➖ |  |  |  | `L2-050` |
| Three separate measures (`measures`) | [✅](dialogs/measures/default.html) | ➖ | ➖ |  |  |  | `L2-026`, `L2-029` |
| Replace the Tutti token (`replace-token`) | [✅](dialogs/replace-token/default.html) | [✅](dialogs/replace-token/busy.html) | [✅](dialogs/replace-token/invalid.html) |  |  |  | `L2-052` |
| Remove the token (`remove-token`) | [✅](dialogs/remove-token/default.html) | [✅](dialogs/remove-token/busy.html) | ➖ |  |  |  | `L2-052` |
| Remove sample data (`remove-sample`) | [✅](dialogs/remove-sample/default.html) | [✅](dialogs/remove-sample/busy.html) | ➖ |  |  |  | `L2-068` |

<!-- coverage:end -->
