# Journey coverage

Which [requirements](L2.md) each [journey](../journeys.md) delivers. A journey's
identifier never changes or gets reused. Rows in the journeys table move when
their value changes, so identifiers need not stay in rank order.

| Journey | Requirements |
| --- | --- |
| J01 | L2-001 |
| J02 | L2-003, L2-004, L2-005 |
| J03 | L2-011, L2-012, L2-013, L2-014, L2-015, L2-017 |
| J04 | L2-007, L2-008, L2-010, L2-020, L2-021, L2-022, L2-023, L2-025 |
| J05 | L2-030, L2-031, L2-034, L2-037, L2-038 |
| J06 | L2-018, L2-040, L2-042 |
| J07 | L2-002, L2-035 |
| J08 | L2-038, L2-039, L2-056 |
| J09 | L2-033, L2-041 |
| J10 | L2-009 |
| J11 | L2-016, L2-019, L2-028 |
| J12 | L2-049, L2-050 |
| J13 | L2-026, L2-027, L2-029 |
| J14 | L2-003 |
| J15 | L2-006 |
| J16 | L2-024 |
| J17 | L2-032 |
| J18 | L2-046, L2-047, L2-048 |
| J19 | L2-043 |
| J20 | L2-068 |
| J21 | L2-036 |
| J22 | L2-051, L2-052 |
| J23 | L2-015, L2-020, L2-061 |
| J24 | L2-045 |
| J25 | L2-044 |

These apply to every journey that touches them, so their work is inside each
journey's effort:

Cross-cutting: L2-053, L2-054, L2-055, L2-057, L2-058, L2-059, L2-060, L2-062, L2-063, L2-064, L2-065, L2-066, L2-067, L2-069, L2-070, L2-071, L2-072, L2-073

## Estimate basis

- Developer-days for one intermediate developer working alone, under the
  [definition of done](../definition-of-done.md): design, mocks, design system,
  detailed design, acceptance tests, code and checks.
- J01 also carries the first Angular, API, database and test setup.
- Journeys are estimated as built in table order. J05 and J06 are proven against
  a fake Tutti; J21 adds the owner's connection settings.
- Completion counts only verified working behaviour. See the local evidence below.

## Local implementation evidence

The journey table counts completed L2 requirements divided by the number mapped to each journey, rounded to whole percentages. Partial requirements stay open. J02 covers dependency validation, J04 covers overlapping limits and gap filling, J05 covers request construction, and J07 covers check-ins. J01 and J10 have one verified requirement each. The acceptance report lists individual scenarios, including partial coverage.
