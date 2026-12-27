# Guizzo design system

Extracted from [docs/mocks](../mocks/README.md) on 2026-12-27
([issue 011](../issues/011-design-system.md)). Open [index.html](index.html) from disk;
no server or network is needed. Every page has a light and dark toggle (`t`, or
`?theme=dark`).

## Foundations

| Page | Covers |
| --- | --- |
| [Color](foundations/color.html) | Palette, roles, both themes and every contrast pair |
| [Typography](foundations/typography.html) | Faces, specimens and roles |
| [Spacing](foundations/spacing.html) | 4px scale and control heights |
| [Layout](foundations/layout.html) | Breakpoints, templates and app frame |
| [Elevation](foundations/elevation.html) | Flat surfaces, one shadow, z-order |
| [Shape](foundations/shape.html) | Radii and borders |
| [Motion](foundations/motion.html) | The flick, the pulse and reduced motion |
| [Iconography](foundations/iconography.html) | Lucide icons and their rules |
| [Theming](foundations/theming.html) | Light, dark, tiers and tokens.json |
| [Responsive](foundations/responsive.html) | Phone and wide examples side by side |
| [Accessibility](foundations/accessibility.html) | WCAG 2.2 AA commitments and gaps |
| [Content](foundations/content.html) | Voice, numbers and message formulas |

## Components

| Component | Variants | States | Source mocks |
| --- | --- | --- | --- |
| [Allowance window (tide)](components/allowance-window.html) | Current; Estimated, with a held reservation; Stale; Unknown | — | [brand](../mocks/pages/brand/system.html), [capacity](../mocks/pages/capacity/default.html), [next-action](../mocks/pages/next-action/default.html) |
| [Avatar](components/avatar.html) | With name | — | Core set, not mocked |
| [Bottom bar](components/bottom-bar.html) | More panel, open | Default, Hover, Focus, Current, Expanded | [assist](../mocks/pages/assist/default.html), [capacity](../mocks/pages/capacity/default.html), [goals](../mocks/pages/goals/default.html) |
| [Brand mark](components/brand-mark.html) | On light and dark samples; With the flick | — | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/default.html), [capacity](../mocks/pages/capacity/default.html) |
| [Breadcrumb](components/breadcrumb.html) | Full | Default, Hover, Focus | Core set, not mocked |
| [Button](components/button.html) | Primary, secondary, destructive, quiet; Title button: a whole card title that opens the item; Block, for a narrow column | Default, Hover, Focus, Active, Disabled, Busy | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/system.html), [capacity](../mocks/pages/capacity/default.html) |
| [Button group (segmented)](components/button-group.html) | Segmented, single select; Toolbar of small actions | Default, Hover, Focus, Active, Disabled | [plan](../mocks/pages/plan/default.html), [feature-form](../mocks/dialogs/feature-form/default.html), [milestone-form](../mocks/dialogs/milestone-form/default.html) |
| [Checkbox](components/checkbox.html) | Single; Group | Default, Focus, Disabled, Checked, Indeterminate, Invalid | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/system.html), [settings](../mocks/pages/settings/default.html) |
| [Chip](components/chip.html) | Filter chips; Static tag | Default, Hover, Focus, Pressed | Core set, not mocked |
| [Code block](components/code-block.html) | Job output | Default, Focus | [jobs](../mocks/pages/jobs/across-reset.html), [send-preview](../mocks/pages/send-preview/default.html), [cancel-job](../mocks/dialogs/cancel-job/default.html) |
| [Date field](components/date-picker.html) | Default | Default, Hover, Focus, Disabled, Read-only, Invalid | [check-in](../mocks/dialogs/check-in/default.html), [defer-work](../mocks/dialogs/defer-work/default.html), [edit-work](../mocks/dialogs/edit-work/default.html) |
| [Dialog](components/dialog.html) | Confirmation; Destructive | Default, Busy, Invalid | [add-window](../mocks/dialogs/add-window/default.html), [approve-work](../mocks/dialogs/approve-work/default.html), [archive-goal](../mocks/dialogs/archive-goal/default.html) |
| [Divider](components/divider.html) | Horizontal; Vertical | — | Core set, not mocked |
| [Empty state](components/empty-state.html) | First run; No matches | — | [capacity](../mocks/pages/capacity/empty.html), [goals](../mocks/pages/goals/empty.html), [inbox](../mocks/pages/inbox/empty.html) |
| [Error page](components/error-page.html) | Server error (500); Not found (404); Not allowed (403) | — | Core set, not mocked |
| [Facts (description list)](components/description-list.html) | Facts; Next action facts stay two-up on a phone | — | [goals](../mocks/pages/goals/checkin-saved.html), [jobs](../mocks/pages/jobs/across-reset.html), [next-action](../mocks/pages/next-action/default.html) |
| [Footer](components/footer.html) | Simple | — | Core set, not mocked |
| [Form field](components/form-field.html) | Help, error and success | — | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/system.html), [inbox](../mocks/pages/inbox/default.html) |
| [Form layout](components/form-layout.html) | Default; With errors | Default, Submitting | [add-window](../mocks/dialogs/add-window/invalid.html), [calibration](../mocks/dialogs/calibration/invalid.html), [check-in](../mocks/dialogs/check-in/invalid.html) |
| [Inline message](components/inline-message.html) | Help, error, success | — | [brand](../mocks/pages/brand/system.html), [inbox](../mocks/pages/inbox/not-saved.html), [settings](../mocks/pages/settings/invalid.html) |
| [Link](components/link.html) | Inline in prose; Standalone, as a quiet button; External | Default, Hover, Focus | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/default.html), [capacity](../mocks/pages/capacity/default.html) |
| [List](components/list.html) | Two-line with status; With reordering | — | [assist](../mocks/pages/assist/critique.html), [goals](../mocks/pages/goals/checkin-saved.html), [inbox](../mocks/pages/inbox/default.html) |
| [Menu](components/menu.html) | Open menu | Default, Hover, Focus, Disabled | Core set, not mocked |
| [Message (alert)](components/alert.html) | Information, success, warning, error; With detail and action | — | [assist](../mocks/pages/assist/aborted.html), [brand](../mocks/pages/brand/system.html), [capacity](../mocks/pages/capacity/blocked.html) |
| [Page, grid, row and stack](components/container-grid-stack.html) | All four; Narrow page for welcome and sign-in; Work beside capacity, from 1100px | — | [assist](../mocks/pages/assist/default.html), [capacity](../mocks/pages/capacity/default.html), [goals](../mocks/pages/goals/default.html) |
| [Pagination](components/pagination.html) | Previous and next | Default, Hover, Focus, Active, Disabled | [plan](../mocks/pages/plan/paged.html) |
| [Panel and card](components/card.html) | Panel; Next action panel: the one emphasised panel on a page; Card | — | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/default.html), [capacity](../mocks/pages/capacity/default.html) |
| [Plan board](components/board.html) | Board | — | [plan](../mocks/pages/plan/default.html), [feature-form](../mocks/dialogs/feature-form/default.html), [milestone-form](../mocks/dialogs/milestone-form/default.html) |
| [Progress bar](components/progress-bar.html) | Determinate; Indeterminate | — | [assist](../mocks/pages/assist/downloading.html), [brand](../mocks/pages/brand/system.html), [goals](../mocks/pages/goals/default.html) |
| [Radio group](components/radio-group.html) | Vertical | Default, Focus, Disabled, Checked, Invalid | Core set, not mocked |
| [Rule ladder](components/rule-ladder.html) | Default | — | [next-action](../mocks/pages/next-action/default.html), [decline-suggestion](../mocks/dialogs/decline-suggestion/default.html), [defer-work](../mocks/dialogs/defer-work/default.html) |
| [Select](components/select.html) | Default; Placeholder option | Default, Hover, Focus, Disabled, Invalid | [assist](../mocks/pages/assist/default.html), [settings](../mocks/pages/settings/default.html), [what-if](../mocks/pages/what-if/default.html) |
| [Side rail](components/sidebar-navigation.html) | A destination | Default, Hover, Focus, Current | [assist](../mocks/pages/assist/default.html), [capacity](../mocks/pages/capacity/default.html), [goals](../mocks/pages/goals/default.html) |
| [Skeleton](components/skeleton.html) | Panel of four bars | — | [brand](../mocks/pages/brand/system.html), [capacity](../mocks/pages/capacity/loading.html), [goals](../mocks/pages/goals/loading.html) |
| [Skip link](components/skip-link.html) | Focused | Focus | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/default.html), [capacity](../mocks/pages/capacity/default.html) |
| [Spinner](components/spinner.html) | With words | — | Core set, not mocked |
| [Status pill (badge)](components/badge.html) | Neutral, primary, success, warning, danger | — | [assist](../mocks/pages/assist/default.html), [brand](../mocks/pages/brand/system.html), [capacity](../mocks/pages/capacity/default.html) |
| [Switch](components/switch.html) | Off and on | Default, Focus, Disabled, On | Core set, not mocked |
| [Table](components/table.html) | Default; Selected row | Default, Hover, Selected | Core set, not mocked |
| [Tabs](components/tabs.html) | Tabs with a panel | Default, Hover, Focus, Active, Disabled | Core set, not mocked |
| [Text field](components/text-field.html) | Text, number and passphrase; With help and with error | Default, Hover, Focus, Disabled, Read-only, Invalid | [assist](../mocks/pages/assist/diff.html), [brand](../mocks/pages/brand/system.html), [inbox](../mocks/pages/inbox/default.html) |
| [Textarea](components/textarea.html) | Default | Default, Hover, Focus, Disabled, Read-only, Invalid | [assist](../mocks/pages/assist/prompt-diff.html), [check-in](../mocks/dialogs/check-in/default.html), [edit-work](../mocks/dialogs/edit-work/default.html) |
| [Toast](components/toast.html) | With undo | — | Core set, not mocked |
| [Tooltip](components/tooltip.html) | Shown | Visible | Core set, not mocked |
| [Top bar](components/top-bar.html) | Phone header | — | [assist](../mocks/pages/assist/default.html), [capacity](../mocks/pages/capacity/default.html), [goals](../mocks/pages/goals/default.html) |

## Patterns

| Pattern | Covers |
| --- | --- |
| [Forms](patterns/forms.html) | Validation, submit and saving |
| [Feedback and loading](patterns/feedback-and-loading.html) | Which feedback when |
| [Empty and error states](patterns/empty-and-error-states.html) | Explain and recover |
| [Navigation and page structure](patterns/navigation-and-page-structure.html) | Shell, titles and views |
| [Dialogs and overlays](patterns/dialogs-and-overlays.html) | Sheets, focus and choice |
| [Data tables and lists](patterns/data-tables-and-lists.html) | Lists, board, tables, reorder |
| [Notifications](patterns/notifications.html) | News lives on the page |
| [Content and tone](patterns/content-and-tone.html) | Words on a screen |

## Tokens

- [tokens.css](tokens/tokens.css): the source of truth.
- [tokens.json](tokens/tokens.json): DTCG export, generated; dark overrides are
  under `$extensions`.
- [contrast-pairs.json](tokens/contrast-pairs.json): the checked pairs.
- [components.css](assets/components.css): the product stylesheet. The mocks use
  it, so a change here changes them.

After editing tokens, regenerate the export:

```sh
python3 .claude/skills/extracting-design-systems/scripts/tokens_to_json.py docs/design-system/tokens/tokens.css
```

The pages are plain HTML and are the source; edit them directly. Each page
carries the same navigation list, so a new page has to be added to all of them.

## Drift found in the mocks

| Mock | Issue | Resolution |
| --- | --- | --- |
| All | Tokens used the mocks' own names, with 32px and 48px steps duplicated | Renamed to tiered semantic names; duplicates merged; mocks now read this system |
| All | No hover or pressed state is drawn | Added from the palette; visible only under a pointer |
| All | 2px, 6px and 10px are off the 4px grid | Kept as named half steps so the design is unchanged |
| [Busy dialogs](../mocks/dialogs/goal-form/busy.html) | Disabled fields look like enabled ones | Kept as designed. **Owner decision needed** |
| [Capacity](../mocks/pages/capacity/default.html) | The yellow reserve segment is below 3:1 on the meter track in light theme | Kept; the figure is written beside it. **Owner decision needed** |
| [Invalid dialogs](../mocks/dialogs/goal-form/invalid.html) | Forms have no `form` element, and the first error is not focused | Documented for the app build (L2-065) |
| [Sign in](../mocks/pages/sign-in/default.html) | Passphrase fields lack `autocomplete` | Documented for the app build |
| Dialogs and settings | Help text is styled with `small muted` utilities | `.field__hint` named for the app; mocks unchanged |
| Forms | Required and optional fields are not marked | Documented for the app build |
| [Plan, paged](../mocks/pages/plan/paged.html) | Only "Next page", with no position or previous | Pagination page specifies both |

## Additions beyond the mocks

These core components are not in the design and await the owner's review: menu,
radio group, switch, tabs, breadcrumb, footer, tooltip, divider, table, avatar,
chip, error page, spinner and toast, plus the pagination position. Their own
pages say so. The design's rule that news lives on the page still applies: see
[Notifications](patterns/notifications.html).

## Verification

`npm test` runs all of this:

- `check_contrast.py`: 108 pairs pass, in light and dark.
- `check_design_system.py`: 0 errors, 0 warnings.
- `tokens.json` matches `tokens.css`; brand colours match
  `docs/assets/tokens.json`; every token is on exactly one foundation page.
- Every page of this site in Chromium at 360 and 1280 px, light and dark: no
  horizontal page scroll, no failing live contrast ratio and no axe WCAG 2.2 A
  or AA finding, and no blank example, clipped panel or hidden anatomy marker at
  either width. Keyboard: skip link, theme toggle and reaching a component.

Not verified: a screen reader, a touch device, 200% text, a 320 px width, forced
colours and browsers other than Chromium.

