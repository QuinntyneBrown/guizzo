# 012 — Design Guizzo feature slices

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 5 days

## Goal

Give implementers a path from each journey to the Angular interface, ASP.NET Core behaviour, durable data and failure cases before ATDD.

## Requirements

Cover every [L2 requirement](../specs/L2.md) with its exact statement and parent. Each feature has context, container, component, class and behaviour views with local sources and inline images.

## Design

[Detailed designs](../detailed-designs/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md).

- [x] 1. N/A — existing specifications are inputs
- [x] 2. N/A — no journey changes or implemented behaviour
- [x] 3. N/A — no UI changes
- [x] 4. N/A — existing mocks supply screen states
- [x] 5. N/A — existing design system supplies components
- [x] 6. Detailed design written
- [x] 7. N/A — the owner waived testing for this documentation-only change
- [x] 8. Status reviewed, pushed to `main` and verified

## Notes

Depends on [011 — Extract the design system](011-design-system.md).

PlantUML rendered all 203 diagrams locally for 32 designs. A temporary check confirmed the L2 statements, parent IDs, sequence traces, C4 notation and PNGs. The [index](../detailed-designs/README.md) records proposed technology choices, undecided rules and live verification gaps. Journey completion and requirement statuses remain unchanged.

Before the waiver, the browser suite passed 607 of 609 cases. The Jobs accessibility scan timed out and the What-if browser closed. The rerun stopped at the owner's request.
