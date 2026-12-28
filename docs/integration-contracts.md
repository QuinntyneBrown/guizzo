# Integration contracts

What Guizzo can rely on from Tutti and from Chrome's on-device model, and what it
must not assume. Checked on 2026-12-27 for
[issue 005](issues/005-integration-contracts.md). Requirements (milestone M2)
must not promise more than this document records.

Three labels are used:

- **Verified:** read in the source or documentation named below.
- **Observed:** seen on the installed Tutti without a credential.
- **Guizzo rule:** a proposal for how Guizzo behaves. M2 turns it into
  requirements.

## Sources and verification

| Source | Revision or date | How it was used |
| --- | --- | --- |
| `QuinntyneBrown/tutti` | `57b739cd0944b6265bd6fdd116785abbe56f1b3f` (`VERSION` 0.1.245) | Read-only; the contract below |
| `QuinntyneBrown/tutti` `main` | `71b91c9abfb3113324eeaecfaa1e842445295091` (`VERSION` 0.1.251) | Compared with 0.1.245 |
| Installed Tutti on this computer | 0.1.245 | Version, CLI help, route strings, two unauthenticated requests |
| [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api) | Last updated 2026-10-21 | On-device model |
| [Get started with built-in AI](https://developer.chrome.com/docs/ai/get-started) | Last updated 2026-12-02 | Hardware, download, activation, privacy |
| [Session management](https://developer.chrome.com/docs/ai/session-management) | Published 2025-01-27 | Sessions |

Tutti source files, all at the 0.1.245 revision:

- [client API reference](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/docs/client-api/README.md)
  and [OpenAPI description](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/docs/client-api/openapi.yaml)
- [`ClientRoutes.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Clients/ClientRoutes.cs),
  [`ClientTokens.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Clients/ClientTokens.cs),
  [`ClientAuthentication.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Security/ClientAuthentication.cs)
- [`JobEndpoints.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Api/JobEndpoints.cs),
  [`JobDraftParser.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Jobs/JobDraftParser.cs),
  [`JobSubmission.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Jobs/JobSubmission.cs),
  [`IdempotencyKeys.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Jobs/IdempotencyKeys.cs),
  [`DedupIdentity.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Jobs/DedupIdentity.cs)
- [`ClientWorkflowEndpoints.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Api/ClientWorkflowEndpoints.cs),
  [`ClientRuns.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Workflows/ClientRuns.cs)
- [`AgentProfiles.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Agents/AgentProfiles.cs),
  [`AgentEvents.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Agents/AgentEvents.cs),
  [`AgentRegistry.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Agents/AgentRegistry.cs),
  [`UsageLimit.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Agents/UsageLimit.cs)
- [`JobWorker.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Worker/JobWorker.cs),
  [`Eligibility.cs`](https://github.com/QuinntyneBrown/tutti/blob/57b739cd0944b6265bd6fdd116785abbe56f1b3f/backend/src/Tutti.Node/Scheduling/Eligibility.cs)

**Deployed comparison.** `tutti --version` and the file version of
`Tutti.Node.dll` both report 0.1.245, and the installed DLL contains the client
route and problem-code strings checked. On 2026-12-27, `GET /api/client` without
a token answered `401` with `WWW-Authenticate: Bearer realm="tutti"` and a
problem body, and `GET /api/client/workflows` answered `401`. A matching version
is not proof that the binary was built from that commit.

**0.1.245 to 0.1.251.** The client routes, job draft, agents, scheduling, CLI
and client API reference did not change. `ClientRuns` now records which saved
workflow a run came from, with no change to the response. Recheck this section
when Tutti is upgraded.

**0.1.251 to 0.1.254.** Compared in source at `21fcb599` on 2026-12-27. The
client-token routes and job draft did not change. New tablet routes serve paired
home-network tablets, not client tokens, and Guizzo does not call them.
`ClientRuns` now passes the workflow ID into the run request, with no change to
the response. The installed `tutti --version` reports 0.1.254; no authenticated
request was made, so live behaviour at this version stays unverified.

**0.1.254 to 0.1.258.** Compared in source at `fced0e45` on 2026-12-27. The
client-token routes, job draft and client API reference did not change. The node
gained a terminal page for paired tablets, which client tokens don't use and
Guizzo does not call. The installed `tutti --version` reports 0.1.257; no
authenticated request was made, so live behaviour stays unverified.

## Allowed routes

**Verified.** A client token reaches these 13 routes and no others. Every other
`/api` route answers it with `403`.

| Route | Use in Guizzo |
| --- | --- |
| `GET /api/client` | Check the token; shows `{ id, name }` |
| `POST /api/jobs` | Dispatch approved work |
| `GET /api/jobs` | Reconcile after a restart or a lost answer |
| `GET /api/jobs/{id}` | Status, waiting reason, agent, usage, result |
| `GET /api/jobs/{id}/events` | Live stream, or the event history as JSON |
| `GET /api/jobs/{id}/output` | Agent output lines |
| `GET /api/jobs/{id}/artifacts` | Published files |
| `GET /api/jobs/{id}/artifacts/{artifactId}` | One file |
| `POST /api/jobs/{id}/cancel` | Cancel a job Guizzo sent |
| `GET /api/client/workflows` | Saved workflows the owner allowed for this token |
| `POST /api/client/workflows/{id}/runs` | Start one |
| `GET /api/client/runs/{id}` | Run and step statuses |
| `GET /api/client/runs/{id}/events` | Run status stream |

There is **no** client route for retry, installed agents, agent priority,
computers, settings, usage limits, subscriptions, accounts, billing, or
cancelling a workflow run.

**Verified and observed.** The `tutti` command has `submit`, `jobs`, `wait`,
`follow`, `cancel`, `workflows` and `start`. `tutti submit` has no option for
`requiredCapabilities` or `maxAttempts`, so it cannot pin an agent or limit
retries. Guizzo therefore calls the HTTP API from its server and does not shell
out to the command.

## Permission boundary

**Verified.**

- The owner creates a named token under **Clients & network**. A token is
  `tutti_` and 43 characters; Tutti stores its hash. Up to 50 active per
  computer. It has no expiry; the owner can rename or revoke it.
- The name identifies the client on every job. It is a label, not a scope: two
  programs with one token are one client.
- A client sees and controls only the jobs and runs it started. Another
  client's job is `404`.
- Per token, the owner chooses allowed web origins and allowed saved workflows.
  There is no per-token limit on agents, job kinds, repositories, `pushBranch`,
  job count or spend.
- A client cannot ask for `git:publish`, a chosen folder, a sign-in or a tool
  server.
- Built-in agents run with unrestricted permissions
  (`--dangerously-skip-permissions` or `--yolo`).

**Guizzo rules.**

- Treat the token as permission to run code on the owner's computer. Guizzo's
  own approval, allow-lists and limits are the only boundary below that.
- Keep the token on the server, in a secret store or `TUTTI_TOKEN`. Never send
  it to the browser, a prompt, a log or the on-device model. Guizzo needs no
  allowed web origin.
- Validate TLS against Tutti's certificate authority. Never turn checks off.
  Tutti's authority publishes no revocation list, so a client that checks
  revocation on Windows must turn off only that check for that authority.
- Never use the owner's browser session or owner-only routes.

## Jobs

**Verified.** `POST /api/jobs` answers `202`. Required: `kind` (`spec`,
`design`, `implement`, `test`, `review`, `custom`), `title` (1 to 200) and
`prompt` (1 to 65,536). Unknown fields are refused with `400`. There is no field
for a model, an account, a token or cost budget, or a start time.

### Agent constraint

`requiredCapabilities` accepts `agent:claude`, `agent:codex`, `agent:agy`,
`agent:copilot`, or the name of a profile the owner configured. It restricts the
**agent profile**: a named job waits for that agent, including while it is at
its usage limit. It does not choose a model, a subscription, an account or a
computer. Name one agent; naming two asks for a computer that has both.

With no `agent:` entry, Tutti picks the first ready profile in the owner's
priority, and can move to another one when the first is at its limit.

A job can run on any computer in the factory, where the same agent may be signed
in to a different account. `localOnly: true` keeps it on the receiving computer.

### Guizzo rules for a draft

- Exactly one `agent:<name>`, the approved provider.
- `localOnly: true`, so the approved profile means the approved sign-in.
- `maxAttempts: 1`. The default is 3, and each automatic retry spends allowance
  again. A retry is a new, separately reserved dispatch.
- A title and prompt that carry Guizzo's dispatch ID.
- `timeLimitSeconds` set from the approved limit.
- `pushBranch` only when the owner approved publication for that repository.

```json contract:client
{ "id": "00000000-0000-4000-8000-0000000000c1", "name": "Guizzo example" }
```

```json contract:job-draft
{
  "kind": "test",
  "title": "[gz-d-0001] Add regression tests for the example parser",
  "prompt": "Dispatch gz-d-0001. Add regression tests for the example parser and report what ran.",
  "repository": { "url": "https://github.com/example-owner/example-repo", "ref": "main" },
  "requiredCapabilities": ["agent:codex"],
  "localOnly": true,
  "maxAttempts": 1,
  "timeLimitSeconds": 1800
}
```

```json contract:submit-answer
{
  "jobId": "00000000-0000-4000-8000-0000000000a1",
  "status": "Queued",
  "deduplicated": false,
  "waiting": {
    "reason": "agent-limit",
    "message": "codex is at its usage limit. The job starts after the limit resets.",
    "agent": "codex",
    "until": "2026-12-27T18:01:00+00:00"
  }
}
```

### Status and agent attribution

Statuses are `Blocked`, `Queued`, `Running`, `Succeeded`, `Failed` and
`Cancelled`. `GET /api/jobs/{id}` returns the draft, status, computer, `result`
and, once an attempt has started, `run`. `run.agent` is the profile that
actually ran; show that, never the requested one. The fields of `run` depend on
the agent ([below](#what-each-provider-exposes)).

A queued job may carry `waiting.reason`: `no-computer-accepting`,
`kind-not-accepted`, `missing-capabilities` (includes an agent that is not
installed), `no-agent`, `all-busy`, `agent-limit`, `agent-signed-out` or
`run-limit`.

Example of a Claude Code job (values are invented):

```json contract:job
{
  "jobId": "00000000-0000-4000-8000-0000000000a2",
  "draft": {
    "kind": "review",
    "title": "[gz-d-0002] Review the example change",
    "prompt": "Dispatch gz-d-0002. Review the example change.",
    "requiredCapabilities": ["agent:claude"],
    "priority": "normal",
    "dependsOn": [],
    "localOnly": true,
    "maxAttempts": 1,
    "pushBranch": false
  },
  "status": "Succeeded",
  "createdBy": "00000000-0000-4000-8000-0000000000d1",
  "attemptCount": 0,
  "cancelRequested": false,
  "idempotencyKey": "gz-d-0002",
  "createdTimestamp": 1,
  "updatedTimestamp": 2,
  "createdAt": "2026-12-27T12:00:00+00:00",
  "run": {
    "agent": "claude",
    "structured": true,
    "turns": 4,
    "inputTokens": 12000,
    "outputTokens": 900,
    "costUsd": 0.08
  },
  "result": { "summary": "Reviewed the example change", "exitCode": 0 }
}
```

Example of an Antigravity job, which reports no usage:

```json contract:job
{
  "jobId": "00000000-0000-4000-8000-0000000000a3",
  "draft": {
    "kind": "custom",
    "title": "[gz-d-0003] Draft the example notes",
    "prompt": "Dispatch gz-d-0003. Draft the example notes.",
    "requiredCapabilities": ["agent:agy"],
    "priority": "normal",
    "dependsOn": [],
    "localOnly": true,
    "maxAttempts": 1,
    "pushBranch": false
  },
  "status": "Running",
  "createdBy": "00000000-0000-4000-8000-0000000000d1",
  "attemptCount": 0,
  "cancelRequested": false,
  "createdTimestamp": 1,
  "updatedTimestamp": 2,
  "createdAt": "2026-12-27T12:00:00+00:00",
  "run": { "agent": "agy", "activeAt": "2026-12-27T12:00:05+00:00" }
}
```

A job's `result` says whether the agent finished, not whether the work is good or
a metric moved. Guizzo accepts evidence separately.

## Idempotency and recovery

**Verified.**

- `Idempotency-Key` is 1 to 128 characters from `A-Z a-z 0-9 . _ : -`.
- The same client, key and body **bytes** within 24 hours return the same job
  with `deduplicated: true` and `Idempotency-Replayed: true`. The same key with
  other bytes is `422 idempotency-key-reused`.
- Keys are stored in Tutti's database and survive a restart. **After 24 hours the
  same request can create a second job.**
- Independently of the key, an identical draft (kind, repository, ref and
  prompt, or kind and `dedupKey`) sent while an earlier one is `Blocked`,
  `Queued` or `Running` returns the earlier job with `deduplicated: true`.
- A workflow start's key lasts as long as its run.
- `GET /api/jobs` supports `status`, `kind`, `q` (words in the title), `within`,
  `place`, `limit` and `cursor`. List rows omit the key; `GET /api/jobs/{id}`
  includes it.

**Guizzo rules.**

1. In one transaction, record the dispatch ID, reservation, exact body bytes and
   key before sending anything.
2. On a timeout, dropped connection, `502` or `503`, resend the same bytes and
   key. Never build the body again.
3. When the first send is 23 hours old or more and no job ID is stored, do not
   resend. Search `GET /api/jobs?q=<dispatch ID>` and match the key or the title.
   If nothing matches, mark the dispatch `ambiguous`, keep the reservation and
   ask the owner.
4. Store the job ID as soon as it is known; afterwards only read it.
5. A `deduplicated` answer for a job ID Guizzo already settled records nothing
   again: one dispatch settles its reservation once, however often results
   arrive.

## Workflows and runs

**Verified.** The list is empty until the owner allows a workflow for the token.
A client sends only parameter values and an optional callback, never steps,
prompts or an agent.

```json contract:run-request
{ "parameters": { "topic": "Example topic" } }
```

```json contract:run-answer
{
  "runId": "00000000-0000-4000-8000-0000000000b1",
  "workflowId": "00000000-0000-4000-8000-0000000000f1",
  "status": "Running",
  "deduplicated": false
}
```

```json contract:run
{
  "id": "00000000-0000-4000-8000-0000000000b1",
  "workflowId": "00000000-0000-4000-8000-0000000000f1",
  "title": "Example workflow",
  "status": "Paused",
  "finished": false,
  "createdAt": "2026-12-27T12:00:00+00:00",
  "steps": [
    { "step": 1, "title": "Prepare", "kind": "custom", "status": "Succeeded" },
    { "step": 2, "title": "Owner approval", "kind": "pause", "status": "Paused" }
  ]
}
```

Run statuses are `Queued`, `Running`, `Paused`, `Needs review`, `Succeeded`,
`Completed with gaps`, `Failed` and `Cancelled`.

**A run exposes no job IDs, agents, usage, results or files, and its jobs are not
in the client's job list. A client cannot cancel or approve a run.**

**Guizzo rules.** A workflow run has an unknown provider and unknown usage.
Start one only when the owner approved that exact workflow and accepts both, and
say that stopping it happens in Tutti. Provider-bound work uses jobs.

## Events

**Verified.** Streams are Server-Sent Events, asked for with
`Accept: text/event-stream`. A `: keepalive` comment arrives after 20 s of
quiet.

| Stream | Events | Resume |
| --- | --- | --- |
| Job | `status`, `output`, `reset`, `end`; `?include=status` omits output | `Last-Event-ID` |
| Output | `snapshot`, `output`, `end` | None; skip lines already read |
| Run | `status` (the whole run), `end` | None; first event is current |

A job `status` event holds status, computer, attempt, `waiting`, `reason` and
`result`, but **not** `run`: read `GET /api/jobs/{id}` for agent and usage. A
token can hold 20 open streams. Only a browser `EventSource` needs the token in
the address; Guizzo uses the header.

Without that header, the job events route returns the job's history as JSON,
including heartbeats and requeues that carry each attempt's `run`. The job's own
`run` covers only the current or last attempt. Tutti can compact that history, so record usage as each attempt ends.

A callback (`url` on this computer or the home network, `secret` of 16 to 256
characters) is signed with `Tutti-Signature: t=…,v1=…` (HMAC-SHA256 of
`t.body`) and carries `Tutti-Delivery`. It is tried 5 times. Guizzo may use it as
a hint, after checking the signature and age, and still reads the job.

## Errors

**Verified.** Errors are `application/problem+json`; a gateway `502` is plain
text.

| Status | Meaning | Guizzo rule |
| --- | --- | --- |
| `400` | Invalid request | Do not retry; release the reservation; show `errors` |
| `401` | Missing, unknown or revoked token | Stop all calls and ask for a token; repeating locks the address out |
| `403` | Route or web origin not allowed | Stop; configuration fault |
| `404` | Not this client's job or run, or workflow not allowed | Keep as unknown; never treat as cancelled |
| `409` | Job already finished, or run cannot start | Read the current state |
| `413` | Body over 128 KiB | Shorten; do not retry unchanged |
| `421` | Wrong host name | Fix the address |
| `422` | Key reused with another body | Stop; Guizzo defect |
| `429` | 10 failed sign-ins in 60 s, or 20 streams | Wait `Retry-After` |
| `500`, `502`, `503` | Tutti or storage unavailable | Back off; resend under the idempotency rules |

Codes: `repository-url-scheme`, `output-schema-external-ref`,
`output-schema-invalid`, `callback-url-not-local`, `idempotency-key-invalid`,
`idempotency-key-reused`, `unknown-dependency`, `dependency-cycle`,
`workflow-parameters-invalid`.

```json contract:problem
{
  "title": "The Idempotency-Key was used for another request",
  "status": 422,
  "detail": "The key gz-d-0001 was used for another request.",
  "code": "idempotency-key-reused"
}
```

A rejected sign-in by an agent, or a usage limit, is not an HTTP error: the job
returns to `Queued` and says why in `waiting`.

## Cancellation

**Verified.** `POST /api/jobs/{id}/cancel` cancels a `Blocked` or `Queued` job
at once. For a `Running` job it answers `202` with `cancelRequested: true`, and
the job is `Cancelled` once the computer stops the agent. It may still finish
first. A finished job is `409`. There is no retry route for a client.

```json contract:cancel-answer
{
  "jobId": "00000000-0000-4000-8000-0000000000a1",
  "status": "Running",
  "cancelRequested": true
}
```

**Guizzo rules.** "Stop dispatch" stops Guizzo sending; it cancels nothing.
"Cancel job" is separate. Keep the reservation until a final status is read.
Usage spent before a cancel is not returned. A job waiting on a usage limit
starts by itself later, so cancel it when its approval or window no longer
applies.

## What each provider exposes

**Verified** for built-in profiles. An owner's custom arguments turn structured
reporting off. A missing field means unknown, never zero.

| `run.agent` | Tokens and turns | Cost | Session and current command | Usage limit and reset |
| --- | --- | --- | --- | --- |
| `claude` | `inputTokens` (cache included), `outputTokens`, `turns`; partial while running | `costUsd`, the CLI's own estimate, when its final event gives it | Yes | From known message wording, or a rejected rate-limit event |
| `codex` | `inputTokens`, `outputTokens`, `turns`, updated when a turn completes | Not reported | Yes | From known message wording |
| `agy` | Not reported | Not reported | Not reported | From known message wording |
| `copilot` | Not reported | Not reported | Not reported | From known message wording |

For all four:

- **Not exposed:** remaining balance, quota or percentage; allocation windows;
  reset schedule; plan; account; model used; premium-request or credit counts;
  history per subscription.
- A limit appears to a client only as `waiting.reason: "agent-limit"` on a
  queued job. `waiting.until` is either the reset the agent stated plus one
  minute, or Tutti's own back-off guess (15 min up to 4 h). A client cannot tell
  them apart. Treat it as "not before about then", never as a window's reset.
- Unrecognised limit wording is an ordinary failure.
- Turns are not billable requests.
- There is no client call that says which agents are installed or signed in.
  Guizzo learns it from a job's `waiting` or `run`.

## Capacity data: manual, stale and unknown

**Guizzo rules.** Tutti provides no balances, so each window's allowance comes
from the owner.

Each observation stores provider, account label, window, unit, value, source
(`manual`, `tutti-run`, `estimate`), observed time and reset time with zone.
Units are never converted without an owner's calibration.

| State | When | Planner behaviour |
| --- | --- | --- |
| Current | Manual figure within its freshness period and before its reset | Use it, less reservations and reserve |
| Estimated | Current figure adjusted by runs or calibration since | Use it, labelled estimated, with the reserve |
| Stale | Older than the freshness period (default 24 h, set by the owner), or its reset has passed | Show the last value and age; do not dispatch against it until the owner confirms |
| Unknown | No observation in this window | Not zero and not full; never dispatch automatically |

- After a reset, the new window is **unknown** unless the owner saved a fixed
  allowance that renews, and then it is **estimated**.
- A reservation stays until the job is final and its usage is settled. Where
  Tutti reports nothing comparable with the window's unit, Guizzo keeps the
  estimate, marks it unconfirmed and offers a manual correction.
- `costUsd` and tokens inform estimate accuracy; they never lower a request or
  percentage balance without calibration.
- A limit signal marks the provider blocked until the owner updates it or a
  later job of that agent runs.

## Provider eligibility

**Guizzo rules.** A provider is eligible for an item only when all hold, checked
in this order. The first failure is the explanation shown.

1. The owner enabled the provider and approved it for this item and repository.
2. An account label is confirmed as the one signed in on the Tutti computer.
3. Each overlapping window is current or estimated, and has room for the
   estimate plus reserves and existing reservations.
4. No unresolved `agent-limit`, `agent-signed-out` or `missing-capabilities`
   signal for that agent.
5. Concurrency and approval limits allow it.

Multiple accounts of one provider can be tracked, but Tutti cannot target one:
only the account currently signed in on that computer is eligible. A substitution
outside the approved set always needs a new approval, and a new dispatch.

## On-device model

**Verified** against the Chrome pages above, unless marked as a Guizzo rule.

- The Prompt API (`LanguageModel`) uses Gemini Nano in Chrome. The status table
  lists Chrome 148 for the web and 138 for extensions; the page also says the
  web API is still being developed. Other browsers are not covered by these
  pages.
- Desktop only: Windows 10 or 11, macOS 13+, Linux, or ChromeOS on Chromebook
  Plus. Not Chrome for Android or iOS.
- Needs at least 22 GB free on the profile volume, and either more than 4 GB of
  VRAM, or 16 GB of RAM with 4 cores. The first download needs an unmetered
  connection.
- `LanguageModel.availability(options)` returns `unavailable`, `downloadable`,
  `downloading` or `available`. Pass the same `expectedInputs` and
  `expectedOutputs` as later calls.
- When a download is needed (`downloadable` or `downloading`), `create()` needs
  user activation: check `navigator.userActivation.isActive`.
- Progress: `create({ monitor })` and its `downloadprogress` events
  (`e.loaded`, 0 to 1).
- `create`, `prompt` and `promptStreaming` take an `AbortSignal`.
  `session.clone()` forks and `session.destroy()` frees it.
- `session.contextUsage` and `session.contextWindow` measure context; a
  `contextoverflow` event reports dropped turns, and an oversized prompt fails
  with `QuotaExceededError`.
- `responseConstraint` (such as a JSON Schema) shapes output.
- Text output only. Listed languages: `en`, `ja`, `es`, `de`, `fr`.
- Top-level pages and same-origin frames; other frames need
  `allow="language-model"`. Not available in Web Workers, so never on Guizzo's
  server.
- The model runs on the device, and Chrome's page says no data is sent to Google
  or a third party when using it. Chrome removes it below 10 GB free, and from
  Chrome 160 after 45 unused days.

**Guizzo rules.**

| Situation | Behaviour |
| --- | --- |
| No `LanguageModel`, `unavailable`, or `availability()` throws | Say why assistance is off; manual planning and ranking work unchanged |
| `downloadable` | Offer a **Download model** button; call `create()` only from that click |
| `downloading` | Show progress; let the owner cancel their wait and continue manually |
| `available` | Offer assistance on the selected local context only |
| Removed later, aborted, overflow or invalid output | Keep the owner's text, explain, offer retry or manual editing |

Never fall back to a cloud model. Validate every proposal against a schema,
show it as an editable diff, and require apply. Model text never approves work,
changes limits or dispatches. An installed Tutti agent is not a fallback for the
on-device model.

## Contract tests

`tests/integration-contracts.test.mjs`, run by `npm test`, holds this document's
examples, route list and provider rows to the contract. It checks documentation
only: it does not prove that Tutti or Chrome behaves this way.

The implementation must add these, against a fake Tutti and a fake
`LanguageModel`, with a controllable clock. None sends a real job.

| ID | Case | Expected |
| --- | --- | --- |
| CT-01 | Send a draft | Exactly one agent, `localOnly`, `maxAttempts: 1`, no unknown field, bearer header, key |
| CT-02 | Answer lost, then resend | Same bytes and key; one job; one settlement |
| CT-03 | Restart 24 h later with no job ID | Lookup, no resend; `ambiguous` keeps the reservation |
| CT-04 | `deduplicated` answer for an active identical job | No second reservation |
| CT-05 | `422 idempotency-key-reused` | Stop and surface a defect |
| CT-06 | `401` | No further calls until the token changes |
| CT-07 | `429` with `Retry-After`, `502`, `503` | Wait, then resend safely |
| CT-08 | `run` absent, or without usage fields | Unknown, never zero |
| CT-09 | `run.agent` differs from the request | Show the actual one; flag for approval |
| CT-10 | `agent-limit` with `until` | Provider blocked; window reset unchanged |
| CT-11 | Cancel while running; job succeeds anyway | Final status wins; settle once |
| CT-12 | Duplicate or late callback and stream events | Ignored; bad signature rejected |
| CT-13 | Stream drops | Resume with `Last-Event-ID`; `reset` clears |
| CT-14 | Workflow run | Provider and usage unknown; no cancel offered |
| CT-15 | Stale or unknown window | No automatic dispatch |
| CT-16 | Each availability value, no activation, abort, invalid output | Manual planning still works; no network call for inference |

## Gaps

- No authenticated request was made: no token was created or read, and no job or
  run was submitted. Response bodies above come from source and the API
  reference, not from a live Tutti.
- Provider output wording, usage figures and limit detection were not exercised
  with real accounts.
- The Prompt API was not run in a browser, and this computer's eligibility was
  not checked.
- The Tutti behaviour described applies to 0.1.245. Upgrades need this document
  and its test reviewed.
