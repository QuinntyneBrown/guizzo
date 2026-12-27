# Guizzo

A little flash of forward motion. Guizzo helps an individual builder answer
“What should I build next, which long-term goal will it move, and which AI
subscription can do it before reset?”

## Status

**Guizzo is not an app yet.** Its interface is designed, mocked in static
HTML and documented as a design system, but there is no front end, API, database or planner, so there is no app
quick start. It will be added here once the app is implemented.

### Works today

| What | How to use it |
| --- | --- |
| Issues Viewer, a local developer tool for this repository's issues | `npm run issues` |
| Clickable HTML mocks of every designed screen; nothing is saved or sent | Open `docs/mocks/index.html` from disk |
| Design system: tokens in light and dark, `tokens.json`, components and patterns | Open `docs/design-system/index.html` from disk; see its [README](docs/design-system/README.md) |
| Root checks: documentation integrity, contract document, Issues Viewer, mock and design system tests | `npm test` |
| Project documents: brief, requirements, definition of done, integration contracts, design record | [Documentation](#documentation) |

### Planned

None of this is built. The [project brief](docs/project-brief.md) is the full
description.

- Long-term goals, a linked roadmap and an idea inbox.
- One explained next action, ranked by a deterministic planner.
- Capacity tracking for Claude Code, OpenAI Codex, Google Antigravity and GitHub
  Copilot. Tutti reports no balances or reset schedules, so allowances come from
  the owner. See the [integration contracts](docs/integration-contracts.md).
- Approved dispatch through Tutti, manual by default, with recovery and an audit
  trail.
- Optional on-device help from Gemini Nano in Chrome, with no cloud fallback.
- A weekly review of outcomes, drift and unused allowance.

The target is a responsive web app for a single owner: Angular front end, ASP.NET
Core (.NET) API, relational storage with migrations and a restart-safe background
planner, running locally alongside Tutti. Progress is tracked by the milestones
in the [product epic](docs/issues/001-guizzo.md).

## Prerequisites

- Git, with access to the private repository.
- [Node.js](https://nodejs.org/) 22 or later, which includes npm.
- Python 3.9 or later on the path as `python3` or `python`; `npm test` uses it to
  check the design system. It needs no packages.
- Chromium for Playwright, installed during setup. The browser tests use it.

The .NET SDK, Angular CLI, a database, Tutti and AI subscriptions are not needed
for anything in the repository today.

## Setup

```sh
git clone https://github.com/QuinntyneBrown/guizzo.git
cd guizzo
npm ci
npx playwright install chromium
npm test
```

## Local development

There is no build step. The only thing to run is the Issues Viewer:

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

## Testing

`npm test` is the single root check. It runs the Node tests and then the
Playwright browser tests. To run one half while working:

```sh
node --test "tests/**/*.test.mjs"   # Node tests only
npx playwright test                 # browser tests only
```

The Node tests fail on missing foundation documents, malformed or unindexed
issues, broken relative links in `README.md`, `AGENTS.md` and `docs/`, and
skills without valid frontmatter. The browser tests cover the Issues Viewer, the
HTML mocks and the design system in Chromium only, including automated
accessibility checks. No test contacts Tutti
or an AI provider.

## Documentation

- [Project brief](docs/project-brief.md): what Guizzo must do
- Requirements: [L1](docs/specs/L1.md), [L2](docs/specs/L2.md) and
  [brief coverage](docs/specs/coverage.md); nothing in them is implemented yet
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
