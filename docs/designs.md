# Designs

## Magic Patterns

| Field | Value |
| --- | --- |
| Project name | Guizzo |
| Project ID | `pfQA88nTSZTckYC6pJYfzi` |
| Stable URL | <https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi> |
| Created | 2026-12-27, for Guizzo only |
| Environment | None, so no other product's code or design system is carried in |

This is the only Magic Patterns project for Guizzo. Reuse it by its ID, including
on a retry. Do not create another. Start with `read_project_guide` and
`list_files` on the ID above.

## HTML mocks

[docs/mocks](mocks/README.md) holds these screens and states as static HTML,
with the [journey matrix](mocks/README.md#journey-coverage) and the few places
where the mocks go beyond the design.

## Brand and design system

- [Brand guide](brand.md): marks, colour, type, layout, components and voice
- [Mark](assets/guizzo-mark.svg), [wordmark](assets/guizzo-wordmark.svg),
  [logo for light surfaces](assets/logo-light.svg),
  [logo for dark surfaces](assets/logo-dark.svg) and [tokens](assets/tokens.json)
- In the project: [Brand and system](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=v3queWzhmTYTWge4zWgX1Y)
  (states `brand` and `system`)

## How to use the design

One design, [Guizzo App](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=sdcmD2f7XErRtYFV5oWdgS), plays every screen; its
navigation and main buttons move between them. Its controls set the theme
(`system`, `light`, `dark`), a 360 px frame (`width`) and a runtime `audit`
badge. Each screen has a `state` control with the values below. Dialogs are
states of the screen they open over. [Page 1](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=jvBeAQtH7mm4JmADvn9e6V)
lays the screens out. The data is invented sample data with a clock at
27 December 2026, 14:10, Europe/Rome.

## Screens

| Screen | States |
| --- | --- |
| [Next action](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=nW8ZAZnRvw12TyB4SYwfMV) | ready, sample, approval, pinned, pinblocked, deferred, declined, updated, plannerFailed, stale, nofit, outage, nogoals, loading, offline, pin, defer, decline |
| [Send preview](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=ipP1RigojrK2JZtYdHUjYa) | preview, sending, sent, duplicate, refused, tooLarge, noTutti, sample, loading, offline |
| [Jobs](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=aR1jren99SqTJx3k8xeWTn) | list, queued, waitingLimit, waitingSignIn, waitingAgent, waitingBusy, waitingComputer, approvalLapsed, running, confirmCancel, cancelling, cancelled, succeeded, substituted, noUsage, failed, retry, ambiguous, retryRefused, resolve, unknownJob, outage, authStopped, defect, rateLimited, rejected, alreadyFinished, streamReset, substituteOffer, acrossReset, serverError, history, confirmStop, stopped, empty, loading, offline |
| [Goals](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=rAsWkcAi33tsXqnw9VUss8) | list, detail, new, invalid, edit, saved, checkin, checkinSaved, archive, archived, paused, conflict, empty, loading, offline |
| [Plan](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=iUcRNSqQNPKfgRuv1owijy) | board, list, paged, reordered, milestones, milestoneForm, featureForm, saved, filters, filtered, noMatches, newItem, removeMilestone, milestoneRemoved, empty, loading, offline |
| [Work item](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=woctcLbQTbShgCHs9sp9cU) | draft, missing, unapproved, approve, ready, edit, cycle, invalidRepo, approvalRemoved, review, closeRefused, closed, loading, offline |
| [Inbox](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=txWgP3Gs8qmjiooieeXCDd) | list, captured, link, linked, error, empty, loading, offline |
| [Capacity](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=wtpF8ft3aMVvmHm9o2iC5f) | all, window, invalid, update, account, calibrate, history, saved, reset, blocked, empty, loading, offline |
| [What if](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=dxcDeSX32sowmpvQGzhAZV) | start, compare, applied, broken, empty, loading, offline |
| [Queue and workflows](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=ae3Rr2p1M5vndcEMvAWkQN) | off, enable, missingLimit, on, limit, expired, stopped, workflows, workflowConfirm, runPaused, workflowsEmpty, loading, offline |
| [Assist](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=icA6kbohnSB3x62PsTMeSd) | unsupported, checkFailed, downloadable, downloading, downloadFailed, downloadCancelled, ready, generating, aborted, diff, critique, promptDiff, applied, rejected, undone, invalid, tooLong |
| [Weekly review](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=r2SPBufzwz4AszpSfRRpuU) | week, noOutcome, noDrift, revised, definitions, commit, committed, empty, loading, offline |
| [Settings](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=uk8Hi9fBp72v9UCpQTW9HX) | main, testing, connected, tokenFailed, certFailed, hostFailed, noTutti, replaceToken, removeToken, networkInvalid, networkOn, invalid, removeSample, saved, loading, offline |
| [Welcome and sign in](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=f5WgKJ5FsoL1nDWRceoSxd) | firstRun, sampleLoading, sampleFailed, signIn, signingIn, wrong, delayed, expired |
| [Brand and system](https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi?file=v3queWzhmTYTWge4zWgX1Y) | brand, system |

## Journey coverage

Each [journey](journeys.md) and the screens and states that design it.

| Journey | Designed by |
| --- | --- |
| J01 | Goals: new, invalid, saved, detail |
| J02 | Plan: newItem, milestones; Work item: draft, missing, edit, approve |
| J03 | Capacity: empty, window, invalid, update, all |
| J04 | Next action: ready, approval, nofit, nogoals |
| J05 | Work item: approve; Send preview: preview, sending, sent, refused |
| J06 | Jobs: queued, running, waitingLimit, noUsage |
| J07 | Work item: review, closeRefused, closed; Goals: checkin, checkinSaved |
| J08 | Jobs: outage, ambiguous, resolve, unknownJob; Send preview: duplicate |
| J09 | Jobs: confirmStop, stopped, confirmCancel, cancelling, retry |
| J10 | Next action: pin, pinned, pinblocked, defer, decline, declined |
| J11 | Capacity: all, reset, history; Next action: ready |
| J12 | Weekly review: week, commit, committed |
| J13 | Weekly review: definitions, noDrift, week; Goals: detail |
| J14 | Inbox: list, captured, link |
| J15 | Plan: board, list, filters, filtered, reordered |
| J16 | What if: compare, applied, broken |
| J17 | Queue and workflows: enable, missingLimit, on, limit, expired |
| J18 | Assist: diff, critique, promptDiff, applied, undone |
| J19 | Queue and workflows: workflows, workflowConfirm, runPaused |
| J20 | Welcome and sign in: firstRun, sampleLoading; Next action: sample |
| J21 | Settings: testing, connected, certFailed, replaceToken |
| J22 | Settings: networkInvalid, networkOn; Welcome and sign in: signIn, wrong, delayed, expired |
| J23 | Settings: main, invalid |
| J24 | Assist: downloadable, downloading, downloadFailed, unsupported |
| J25 | Jobs: history |

## Requirement coverage

Each [L2 requirement](specs/L2.md) and where its interface is designed. The
design shows what the owner sees. It does not implement or prove behaviour, so
every requirement stays `Not started`.

| Requirement | Designed by |
| --- | --- |
| L2-001 | Goals: new, invalid, detail, archive, paused |
| L2-002 | Goals: checkin, detail, list |
| L2-003 | Inbox: list, link; Plan: milestones, milestoneForm, featureForm, removeMilestone |
| L2-004 | Work item: draft, missing, unapproved, approvalRemoved |
| L2-005 | Work item: cycle |
| L2-006 | Plan: board, list, filtered, reordered |
| L2-007 | Next action: ready, approval, nogoals |
| L2-008 | Next action: ready |
| L2-009 | Next action: pin, pinned, pinblocked, deferred, declined |
| L2-010 | Next action: updated |
| L2-011 | Capacity: empty, account |
| L2-012 | Capacity: window, invalid, all |
| L2-013 | Capacity: all, blocked |
| L2-014 | Capacity: update, calibrate, saved |
| L2-015 | Capacity: all; Next action: stale |
| L2-016 | Capacity: reset; Jobs: acrossReset |
| L2-017 | Capacity: all, empty |
| L2-018 | Jobs: noUsage, history |
| L2-019 | Capacity: all, history |
| L2-020 | Next action: ready, nofit; Send preview: refused |
| L2-021 | Next action: nofit; Send preview: preview |
| L2-022 | Next action: ready, pinned |
| L2-023 | Next action: nofit |
| L2-024 | What if: start, compare, applied, broken |
| L2-025 | Next action: nofit; Capacity: empty |
| L2-026 | Weekly review: week, definitions; Goals: detail |
| L2-027 | Weekly review: week, noDrift |
| L2-028 | Weekly review: week; Capacity: history |
| L2-029 | Weekly review: definitions, week |
| L2-030 | Work item: approve, approvalRemoved; Send preview: preview |
| L2-031 | Send preview: preview, refused, tooLarge |
| L2-032 | Queue and workflows: enable, missingLimit, on, limit, expired, stopped |
| L2-033 | Jobs: confirmStop, confirmCancel, retry, retryRefused |
| L2-034 | Jobs: substituted, substituteOffer |
| L2-035 | Work item: review, closeRefused, closed |
| L2-036 | Settings: testing, connected, tokenFailed, certFailed, noTutti |
| L2-037 | Send preview: preview, tooLarge |
| L2-038 | Send preview: duplicate; Jobs: ambiguous, defect |
| L2-039 | Jobs: rejected, authStopped, unknownJob, rateLimited, outage, alreadyFinished; Settings: hostFailed |
| L2-040 | Jobs: running, streamReset, succeeded |
| L2-041 | Jobs: cancelling, cancelled |
| L2-042 | Jobs: waitingLimit, waitingSignIn, waitingAgent, waitingBusy, waitingComputer, approvalLapsed |
| L2-043 | Queue and workflows: workflows, workflowConfirm, runPaused, workflowsEmpty |
| L2-044 | Jobs: history |
| L2-045 | Assist: unsupported, checkFailed, downloadable, downloading, downloadFailed, downloadCancelled |
| L2-046 | Assist: ready, generating, aborted, critique, promptDiff |
| L2-047 | Assist: diff, invalid, tooLong, applied, rejected, undone |
| L2-048 | Assist: diff, ready |
| L2-049 | Weekly review: week, empty, revised |
| L2-050 | Weekly review: noOutcome, commit, committed |
| L2-051 | Settings: networkInvalid, networkOn; Welcome and sign in: signIn, delayed |
| L2-052 | Settings: replaceToken, removeToken |
| L2-053 | Work item: invalidRepo; Jobs: running |
| L2-054 | No interface: an outbound-traffic and logging rule; Assist and Send preview state what leaves |
| L2-055 | No interface: storage and migrations; a failed migration stops the server at startup |
| L2-056 | Next action: plannerFailed |
| L2-057 | Goals: loading, empty, offline; Jobs: serverError, outage; Send preview: sending |
| L2-058 | Goals: conflict |
| L2-059 | Settings: main; Capacity: all |
| L2-060 | Plan: board, list |
| L2-061 | Brand and system: brand, system; Settings: main |
| L2-062 | Plan: paged; Next action: loading |
| L2-063 | Jobs: noUsage; Weekly review: noOutcome |
| L2-064 | Brand and system: system; Goals: new |
| L2-065 | Goals: invalid; Plan: reordered; Next action: updated |
| L2-066 | Assist: downloading |
| L2-067 | No interface: application structure |
| L2-068 | Welcome and sign in: firstRun, sampleLoading, sampleFailed; Send preview: sample; Settings: removeSample |
| L2-069 | No interface: test infrastructure |
| L2-070 | Next action: ready; Send preview: preview, duplicate; Work item: closed |
| L2-071 | No interface: end-to-end tests of the built app |
| L2-072 | No interface: browser tests of the built app |
| L2-073 | No interface: evidence records; see the gaps below |

## Audit against the brief

Checked on 2026-12-27 against the [brief](project-brief.md) by reading the
screens' states and previews.

| Brief | Where it shows | Gaps found in the audit and closed |
| --- | --- | --- |
| 1 Goals, roadmap, work | Goals, Plan, Work item, Inbox | Milestone, feature and repository forms; resume; horizon, due date and provider approval |
| 2 Explained next action | Next action: facts, rule ladder, alternatives, blocked, change the plan | Restoring declined work; main action moved up on phones |
| 3 Four providers | Capacity and the capacity panel on Next action | None |
| 4 Planning under constraints | Next action, What if, Send preview | Failed planner run; paging |
| 5 Approval and Tutti | Send preview, Jobs, Queue and workflows | Substitute offer, refused and finished jobs, stream reset, usage across a reset, sample refusal |
| 6 On-device model | Assist | Alignment critique and prompt refinement results |
| 7 Weekly review | Weekly review | None |
| Proof: twelve-request example | Next action `ready` (12 left, 2 reserved, 10-request test task), Send preview `duplicate` | The 1-request and 11-request tasks appear only as blocked reasons, not as that exact fixture |

## Verification

Run on 2026-12-27 in Magic Patterns' live preview with the `audit` control on. It
counts, in the rendered screen: horizontal overflow, text below WCAG AA
contrast, controls under 24 by 24 px and controls without a name.

| Width | Theme | Screens | Result |
| --- | --- | --- | --- |
| 360 px | Dark | All 14 app screens and the system sheet, several with a dialog open | All counts 0 |
| 768 px | Light | All 14 app screens and the brand sheet | All counts 0 |
| 1280 px | Dark, some Light | All 14 app screens and the system sheet | All counts 0 |

- The 360 px checks use the design's 360 px frame inside a 390 px window. Layout
  follows the frame width through container queries.
- Light at 360 px was checked on Jobs and Send preview, and previewed without the
  badge on Next action.
- States added after the three passes were rechecked only for: milestones, an
  ambiguous and a refused job, and the sample send preview, all at 360 px.
- Visible keyboard focus was previewed on the system sheet and in open dialogs.
- Token contrast in both themes is checked by `npm test`.

## Access

Checked on 2026-12-27 through the Magic Patterns connector, signed in to the
owner's account. Nothing was published or shared. Finishing a design session
builds each design at an unlisted link that anyone holding it can open; those
links are not recorded here. Keep the project private.

## Not verified

- Only the states behind the results above were previewed; no other state, width
  or theme should be assumed checked.
- No full keyboard walk-through, screen reader, touch device, 200% text, 320 px
  or reduced-motion run. Dialog focus trapping and Escape were not exercised.
- The audit badge is not a WCAG conformance test.
- Forms show states. They do not validate, save or calculate anything.
- The design loads its fonts from Google Fonts. The app must bundle them.
- Conflicting edits are designed on Goals only; other records reuse that pattern.
- The project was not opened in a signed-in browser, and the connector does not
  report its sharing setting.
- The owner has not reviewed the identity or the screens.
