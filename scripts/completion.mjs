import { readFileSync, writeFileSync } from "node:fs";
import { gaps } from "./coverage.mjs";
const read = (path) => readFileSync(path, "utf8");
const collect = (suite) => [
  ...(suite.specs ?? []),
  ...(suite.suites ?? []).flatMap(collect),
];
const report = JSON.parse(read("test-results/results.json"));
const detailed = read("docs/specs/L2.md");
const missing = gaps(detailed, collect(report));
const open = missing.filter((key) => key.includes("#"));
const total = [...detailed.matchAll(/^\d+\. /gm)].length;
const lines = [
  "# Local ATDD evidence",
  "",
  total -
    open.length +
    " of " +
    total +
    " criteria have passing browser evidence. This count excludes Node-only checks.",
  "",
  "| Requirement | Status | Missing browser scenarios |",
  "| --- | --- | --- |",
];
for (const section of detailed.split(/^## (?=L2-)/m).slice(1)) {
  const id = section.slice(0, 6);
  const status = section.match(/Status:\*\* ([^\r\n]+)/)[1];
  lines.push(
    "| " +
      section.split(/\r?\n/)[0] +
      " | " +
      status +
      " | " +
      (open.filter((k) => k.startsWith(id)).join(", ") || "None") +
      " |",
  );
}
for (const row of read("docs/journeys.md").split("\n"))
  if (row.startsWith("| J") && !row.includes("| 100% |"))
    missing.push(row.slice(2, 5));
for (const section of read("docs/specs/L1.md")
  .split(/^## (?=L1-)/m)
  .slice(1))
  if (!section.includes("**Status:** Done")) missing.push(section.slice(0, 6));
for (const row of read("docs/issues/README.md").split("\n"))
  if (row.startsWith("| [") && row.includes("| Open |"))
    missing.push("Issue " + row.slice(3, 6));
lines.push("", "## Open checks", "", missing.join(", ") || "None");
writeFileSync("test-results/acceptance.md", lines.join("\n") + "\n");
console.log(
  lines[2],
  "\nOpen checks:",
  missing.length,
  "\nSee test-results/acceptance.md",
);
if (
  missing.length ||
  !total ||
  report.stats.unexpected ||
  report.stats.skipped ||
  report.stats.flaky
)
  process.exitCode = 1;
