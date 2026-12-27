# Download model

## Overview

The optional browser model drafts planning text on the device. The owner controls its download and can continue manual work throughout.

## Description

Angular `DownloadPage` follows the [assist mock](../../../mocks/pages/assist/default.html). The TypeScript `DownloadHandler` keeps support and progress in browser memory. Operations marked `LOCAL` stay inside the browser.

The adapter checks LanguageModel availability with the same options used for creation. An absent API or exception disables assistance alone. Only an explicit Download model click starts a downloadable session with user activation.

The progress listener exposes a labelled value. AbortController cancels the wait and disposes listeners. It makes no claim about browser-managed background transfer. A failed or aborted session offers retry.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Probe` | `LOCAL availability` | Expose download or ready state | Absent, unavailable or exception — explain manual path |
| `Download` | `LOCAL click` | Retain ready session in memory | Cancelled or failed — abort wait and offer retry |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-045` | `L1-009` | Assistance uses the browser's `LanguageModel` (Gemini Nano). Download starts only from an explicit owner action. |

## Diagrams

The optional browser model drafts planning text on the device.

![Download model — c4 context](diagrams/c4-context.png)

Angular presents the assist surface. The browser manages model availability.

![Download model — c4 container](diagrams/c4-container.png)

`DownloadHandler` coordinates the operations below.

![Download model — c4 component](diagrams/c4-component.png)

The handler uses `ModelState` facts to construct a typed page result.

![Download model — class](diagrams/class.png)

`Probe` — call availability without creating a session.

![Download model — sequence probe](diagrams/sequence-probe.png)

`Download` — call create from activated click and observe progress.

![Download model — sequence download](diagrams/sequence-download.png)
