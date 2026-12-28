# Issues

Issues are numbered Markdown files, created from [TEMPLATE.md](TEMPLATE.md).
Do not use GitHub Issues.

## Browse

Requires Node.js 22 or later. The viewer itself has no dependencies.

```sh
npm run issues
```

Open <http://127.0.0.1:4321>. It listens on this machine only, updates as files
change and stops with Ctrl+C. To use another port, set `PORT`
(`PORT=5000 npm run issues`, or `$env:PORT=5000; npm run issues` in
PowerShell). Without a server, open `tools/issues-viewer/index.html` from disk
and choose the `docs/` folder.

## Conventions

- File name `NNN-short-slug.md`, numbered from `001` without gaps or reuse.
- Title `# NNN — Title`.
- One meta line:
  `**Status:** Open · **Type:** Slice · **Journey:** J01 · **Effort:** 1 day`.
  Status is `Open` or `Completed`, Type is `Slice` or `Epic`, Journey is a code
  from `docs/journeys.md` or `n/a`. Epics have no effort of their own.
- Slices keep all eight [definition of done](../definition-of-done.md) steps.
- A completed issue has no unchecked items.
- Record a dependency under Notes as a link, for example
  `Depends on [002 — Project foundation](002-project-foundation.md).` The
  viewer opens the linked issue in place.

## Index

| Issue | Type | Status |
| --- | --- | --- |
| [001 — Guizzo](001-guizzo.md) | Epic | Completed |
| [002 — Project foundation](002-project-foundation.md) | Slice | Completed |
| [003 — Magic Patterns project](003-magic-patterns-project.md) | Slice | Completed |
| [004 — Issues Viewer](004-issues-viewer.md) | Slice | Completed |
| [005 — Integration contracts](005-integration-contracts.md) | Slice | Completed |
| [006 — Root README](006-root-readme.md) | Slice | Completed |
| [007 — Product requirements](007-product-requirements.md) | Slice | Completed |
| [008 — Rank user journeys by value](008-user-journeys.md) | Slice | Completed |
| [009 — Design the brand and every interface](009-brand-and-interface-design.md) | Slice | Completed |
| [010 — Build HTML mocks from the designs](010-html-mocks.md) | Slice | Completed |
| [011 — Extract the design system](011-design-system.md) | Slice | Completed |
| [012 — Design Guizzo feature slices](012-detailed-designs.md) | Slice | Completed |
| [013 — Run local acceptance workflow](013-local-atdd.md) | Slice | Completed |
| [014 — Save goals and record progress](014-local-goals.md) | Slice | Completed |
| [015 — Plan work across allowance windows](015-local-planning.md) | Slice | Completed |
| [016 — Prove replay and settlement locally](016-dispatch-proof.md) | Slice | Completed |
| [017 — Draft with browser assistance](017-local-assist.md) | Slice | Completed |
| [018 — Review local outcomes and commitments](018-weekly-review.md) | Slice | Completed |
| [019 — Verify the local workspace](019-workspace-proof.md) | Slice | Completed |
| [020 — Override a recommendation](020-overrides.md) | Slice | Completed |
| [021 — Track allowance history and freshness](021-window-history.md) | Slice | Completed |
| [022 — Explain rankings and blocked work](022-action-reasons.md) | Slice | Completed |
| [023 — Organize linked roadmap work](023-roadmap.md) | Slice | Completed |
| [024 — Separate alignment and capacity efficiency](024-review-measures.md) | Slice | Completed |
| [025 — Preserve edits through connection failures](025-local-retry.md) | Slice | Completed |
| [026 — Protect local data on input and upgrade](026-data-safety.md) | Slice | Completed |
| [027 — Preview exact fixture requests](027-local-preview.md) | Slice | Completed |
| [028 — Compare a proposed reserve change](028-what-if.md) | Slice | Completed |
| [029 — Match the Tutti submission contract](029-submit-contract.md) | Slice | Completed |
| [030 — Follow a manually confirmed local job](030-follow-job.md) | Slice | Completed |
| [031 — Rebuild the foundation on the designed architecture](031-foundation.md) | Slice | Completed |
| [032 — Connect Tutti safely and keep its token secret](032-connect-tutti-secrets.md) | Slice | Completed |
| [033 — Recover from outages, refusals and restarts without repeating work](033-recover-dispatch.md) | Slice | Completed |
| [034 — Stop, cancel, retry and trace dispatches](034-control-jobs.md) | Slice | Completed |
| [035 — Run a rolling queue and start saved workflows](035-queue-workflows.md) | Slice | Completed |
| [036 — Protect network access with a passphrase and HTTPS](036-network-sign-in.md) | Slice | Completed |
| [037 — Meet the limits, wording and build checks](037-limits-wording-pages.md) | Slice | Completed |
| [038 — Prove the suite and record what is unverified](038-proof-and-gaps.md) | Slice | Completed |
