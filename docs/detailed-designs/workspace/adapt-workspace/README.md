# Adapt workspace

## Overview

The application shell keeps the next action visible across screen sizes. It supplies common navigation, theme and feedback for the feature pages.

## Description

Angular `DisplayPage` follows the [settings mock](../../../mocks/pages/settings/default.html). `DisplayClient` maps API replies to view state. ASP.NET Core `DisplayEndpoints` delegates to `DisplayHandler`. EF Core maps `DisplaySettings` in the local store.

The shell uses Guizzo design tokens, system colour preference until overridden and separate Angular templates and BEM stylesheets. The side rail gives way to bottom navigation on narrow screens.

Compact rows reflow at 320 CSS px and allow 200% text. Touch targets measure at least 24 × 24 CSS px. Native move buttons accompany dragging. Dialogs capture focus and restore it to their trigger. The first invalid field receives focus and references its error text. Status announcements use a polite live region. Charts include labelled values. Reduced motion removes decorative transitions and smooth scrolling. The shell loads the next action before history and pages lists above 100 rows.

| Operation | Entry point | Result | Alternate path |
| --- | --- | --- | --- |
| `Configure` | `PUT /api/settings/display` | Persist choices and respect device motion preference | Invalid preference — keep previous settings |
| `Load` | `GET /api/next` | Return first action before paged history | No known outcome — label missing measure explicitly |
| `Reorder` | `PUT /api/plan/order` | Persist identical order for both inputs | Boundary reached — keep focus and explain position |

## Requirements

| L2 ID | Refines (L1) | Requirement |
| --- | --- | --- |
| `L2-060` | `L1-013` | Setup, planning and monitoring work at 360, 768 and 1280 px and above, by touch, pointer and keyboard. |
| `L2-061` | `L1-013` | Guizzo has its own Italian-inspired identity, light and dark themes and a clear work surface. |
| `L2-062` | `L1-013` | Targets apply to the data volume and computer in A-07. |
| `L2-063` | `L1-005` | Wording is plain and never equates activity with results. |
| `L2-064` | `L1-014` | Every screen, dialog and state meets WCAG 2.2 AA. |
| `L2-065` | `L1-014` | Changes, errors, charts and reordering work without sight or a pointer. |
| `L2-066` | `L1-014` | Motion respects the system preference. |

## Diagrams

The application shell keeps the next action visible across screen sizes.

![Adapt workspace — c4 context](diagrams/c4-context.png)

Angular presents the settings surface. The .NET host accesses `DisplaySettings` through SQLite.

![Adapt workspace — c4 container](diagrams/c4-container.png)

`DisplayHandler` coordinates the operations below.

![Adapt workspace — c4 component](diagrams/c4-component.png)

The handler uses `DisplaySettings` facts to construct a typed page result.

![Adapt workspace — class](diagrams/class.png)

`Configure` — validate theme, zone and freshness.

![Adapt workspace — sequence configure](diagrams/sequence-configure.png)

`Load` — read indexed plan projection.

![Adapt workspace — sequence load](diagrams/sequence-load.png)

`Reorder` — resolve move button or drag intent.

![Adapt workspace — sequence reorder](diagrams/sequence-reorder.png)
