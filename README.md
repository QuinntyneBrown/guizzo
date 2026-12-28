# Guizzo

A little flash of forward motion. Guizzo helps an individual builder answer
“What should I build next, which long-term goal will it move, and which AI
subscription can do it before reset?”

## Status

Guizzo runs locally as an Angular and ASP.NET Core application with SQLite. Every
[requirement](docs/specs/L2.md) passes its acceptance tests against fixtures on
one Windows computer in Chromium. It has not sent a job to a live Tutti, read a
real provider account or run a real on-device model; see
[verification gaps](docs/verification-gaps.md).

### Quick start

Use Node 22.13+ and the .NET 10 SDK. From the repository root run

```sh
npm ci
npm --prefix web ci
npm start
```

Open <http://127.0.0.1:5168>. The workspace starts empty and persists in
`guizzo.db`. A database from an earlier version is upgraded on a copy, so a
failed upgrade leaves it unchanged. Choose **Explore with sample data** to try the
four providers, then **Settings → Remove sample data** for a clean start. Stop
with Ctrl+C.

For your own plan, create a goal under **Goals**, then add an account window under
**Capacity**. Under **Plan**, choose **Add work** and pick the goal. Open the item,
choose **Edit**, add a contribution, value, effort, an acceptance check, a provider
and its estimate, mark it Ready, then **Review and approve**. Ideas captured in the
**Inbox** need a milestone and feature before they can be linked. No Tutti token
or model is required.

### Optional local Tutti connection

Under **Settings → Tutti connection**, enter the HTTPS address and, if needed,
the path to Tutti's certificate authority. Add a dedicated client token there, or
set `TUTTI_TOKEN` in the server environment. A token saved in Settings is stored
beside the database, protected by your Windows account, and is never sent to the
browser. **Test connection** checks the client name and submits no job.

Sending is manual unless you turn on the queue. Review the exact request before
you send it. Confirm the provider profile's sign-in and allowance first, because
Tutti cannot enforce the account or your estimate, and the agent may modify files
and consume allowance. An uncertain submission keeps its reservation until you
resolve it under **Jobs**. No test or example uses a live Tutti service.

### Works today

- Long-term goals with check-ins, a roadmap of milestones, features and work,
  and an idea inbox.
- One explained next action from a deterministic planner, with pin, defer,
  decline and what-if.
- Capacity windows you enter for Claude Code, OpenAI Codex, Google Antigravity
  and GitHub Copilot, with resets, holds, forecasts and calibration. Tutti
  reports no balances or reset schedules; see the
  [integration contracts](docs/integration-contracts.md).
- Approved dispatch through Tutti, manual by default, with follow-up, recovery,
  stop, cancel, retry, a rolling queue, saved workflows and an audit trail.
- Optional on-device help from Gemini Nano in Chrome, with no cloud fallback.
- A weekly review of outcomes, alignment, drift and unused allowance.
- Optional access from phones and tablets on your network, over HTTPS with a
  passphrase.

Also in the repository: the [HTML mocks](docs/mocks/README.md), the
[design system](docs/design-system/README.md) and the Issues Viewer
(`npm run issues`).

## Prerequisites

- Git, with access to the private repository.
- [Node.js](https://nodejs.org/) 22.13 or later, which includes npm.
- Python 3.9 or later on the path as `python3` or `python`; `npm test` uses it to
  check the design system. It needs no packages.
- Chromium for Playwright, installed during setup. The browser tests use it.

The .NET 10 SDK is required. Angular CLI and SQLite are project dependencies.

## Setup

```sh
git clone https://github.com/QuinntyneBrown/guizzo.git
cd guizzo
npm ci
npm --prefix web ci
npx playwright install chromium
npm test
```

## Local development

Run the app with `npm start`. To browse the issue tracker separately run

```sh
npm run issues
```

Then open <http://127.0.0.1:4321>. It listens on this machine only, updates as
files under `docs/` change and stops with Ctrl+C. To use another port:

```sh
PORT=5000 npm run issues          # bash or zsh
```

```powershell
$env:PORT=5000; npm run issues    # PowerShell
```

To browse without a server, open `tools/issues-viewer/index.html` from disk and
choose the `docs/` folder.

| Path | Contents |
| --- | --- |
| `docs/` | Brief, requirements, definition of done, contracts and issues |
| `scripts/` | Documentation integrity checks |
| `docs/mocks/` | Static HTML mocks |
| `docs/design-system/` | Design tokens, component styles and their documentation |
| `tools/issues-viewer/` | The Issues Viewer |
| `tests/` | Node tests, plus Playwright specs and page objects in `tests/browser/` |
| `.agents/skills/`, `.claude/skills/` | Skills for coding agents |

## Local ATDD workflow

1. Pick the next missing criterion in `test-results/acceptance.md` after running
   `npm run atdd`. Record the issue, design and expected behaviour.
2. Add a page-object test under `tests/browser/specs`. Include the criterion
   in its title, for example `L2-057#1`. To build, run and verify the failure
   for a missing retry action, use `npm run slice -- red "L2-057#1" Retry save`.
   Use the expected message for your own scenario. Inspect the failure.
3. Implement the smallest change, then run `npm run slice -- green "L2-057#1"`.
   Keep all browser tests, page objects and Playwright configuration unchanged
   between phases. The runner verifies their contents, test titles and criterion and saves local
   results in `.atdd/`. Refactor and rerun the green phase.
   Record the evidence and update requirement and journey status.
4. Run `npm run atdd` for both root regressions and the completion check.
   It returns nonzero for failing regressions or incomplete delivery. A green
   regression suite alone does not close a requirement. The report counts
   browser evidence only. Record live verification gaps in the issue.

Tests use temporary databases and a loopback fake. What they do not exercise is
listed in [verification gaps](docs/verification-gaps.md). No background
automation or remote runner is installed.

## Testing

`npm test` is the single root check. It builds Angular and .NET, runs the Node tests and then the
Playwright browser tests. To run one half while working:

```sh
node --test "tests/**/*.test.mjs"   # Node tests only
npx playwright test                 # browser tests only
```

The Node tests fail on missing foundation documents, malformed or unindexed
issues, broken relative links in `README.md`, `AGENTS.md` and `docs/`, and
skills without valid frontmatter. The browser tests cover the product, the Issues Viewer, the
HTML mocks and the design system in Chromium only, including automated
accessibility checks. No test contacts Tutti
or an AI provider.

## Documentation

- [Project brief](docs/project-brief.md): what Guizzo must do
- Requirements: [L1](docs/specs/L1.md), [L2](docs/specs/L2.md) and
  [brief coverage](docs/specs/coverage.md)
- [User journeys](docs/journeys.md), ranked by value, with
  [requirement coverage](docs/specs/journey-coverage.md)
- [Product epic and milestones](docs/issues/001-guizzo.md)
- [Integration contracts](docs/integration-contracts.md): what Tutti and the
  on-device model expose, and the known gaps
- [Brand guide](docs/brand.md): logo, colour, type and voice
- [Designs and the Magic Patterns project](docs/designs.md): screens, states and coverage
- [HTML mocks](docs/mocks/README.md): every screen and state, with a journey matrix
- [Design system](docs/design-system/README.md): tokens, components, states and patterns
- [Detailed designs](docs/detailed-designs/README.md) for Angular, ASP.NET Core, storage and the planner
- [Issues](docs/issues/README.md): index, conventions and viewer
- [Definition of done](docs/definition-of-done.md)
- [Verification gaps](docs/verification-gaps.md): what no test has exercised
- [Project guidance](AGENTS.md)

## Contributing

[AGENTS.md](AGENTS.md) and the [definition of done](docs/definition-of-done.md)
are authoritative. In short:

1. Give every change a numbered issue: copy
   [the template](docs/issues/TEMPLATE.md) into `docs/issues/` and add it to the
   [index](docs/issues/README.md). GitHub Issues are not used.
2. Work through the definition of done in order, marking steps that do not apply
   as `N/A` with a reason.
3. For software, work test first: record the criterion, watch a test fail for the
   expected reason, make it pass, refactor and run regressions. Browser journeys
   use Playwright with page objects.
4. Commit on `main` as `NNN: <title>`. No branches, pull requests or force-pushes.
5. Run `npm test` on the exact revision before pushing, and again after
   integrating remote changes. Never weaken a check.

Never commit credentials, use real owner work as test data, deploy publicly or
buy services.

## License

[MIT](LICENSE). The repository was created from
[bozza](https://github.com/QuinntyneBrown/bozza), and the included skills come
from
[Tutti](https://github.com/QuinntyneBrown/tutti/tree/e83b92fd05e8845a076bf3abd3ac275365aa8529).
