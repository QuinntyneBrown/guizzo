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
on a retry. Do not create another.

## Contents

| Item | ID | Notes |
| --- | --- | --- |
| "Page 1" page | `jvBeAQtH7mm4JmADvn9e6V` | Holds the brief |
| "Project brief" document | `vM1hBKEVVRKkEcZ2bgMZe2` | Copy of [the brief](project-brief.md), which stays authoritative |

There are no designs or screens yet. They start after the L1/L2 requirements and
the user journeys are ready.

## Access

Checked on 2026-12-27 through the Magic Patterns connector:

- The project list shows "Guizzo" under this ID with `owner` permission.
- Its files list and the brief document read back, and writing to it succeeded.
- The project was created private to its owner's account as far as these steps
  go: nothing was published or shared. Keep it that way.

The next design step needs the Magic Patterns connector signed in to the same
account. Start with `read_project_guide` and `list_files` on the ID above.

## Not verified

- The URL was not opened in a signed-in browser. An anonymous request returns
  HTTP 200 with only the application shell, which does not identify the project.
- The connector does not report the sharing setting, so privacy rests on no
  publish or share action having been taken.
