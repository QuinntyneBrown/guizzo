import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  unlinkSync,
} from "node:fs";
import { qualifies } from "./phase.mjs";
const [phase, id, ...words] = process.argv.slice(2);
const expected = words.join(" ");
if (
  !/^L2-\d{3}#[1-9]\d*$/.test(id) ||
  !["red", "green"].includes(phase) ||
  (phase === "red" && !expected)
)
  throw Error(
    'Use npm run slice -- red L2-057#1 "expected text" or npm run slice -- green L2-057#1',
  );
const [req, n] = id.split("#");
const section = readFileSync("docs/specs/L2.md", "utf8")
  .split(/^## /m)
  .find((s) => s.startsWith(req + ":"));
const criterion = section?.split(/\r?\n/).find((s) => s.startsWith(n + ". "));
if (!criterion) throw Error("Unknown criterion");
console.log(req, criterion);
const folder = ".atdd/" + id.replace("#", "-");
mkdirSync(folder, { recursive: true });
const red = folder + "/red.json";
const green = folder + "/green.json";
if (phase === "red" && existsSync(red)) unlinkSync(red);
if (existsSync(green)) unlinkSync(green);
if (phase === "green" && !existsSync(red))
  throw Error("Run and verify the failing test first");
const run = spawnSync(
  process.execPath,
  [
    "node_modules/@playwright/test/cli.js",
    "test",
    "--grep",
    id + "\\b",
    "--reporter=json",
    "--workers=1",
    "--output=" + folder + "/artifacts",
  ],
  { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
);
if (run.error) throw run.error;
const report = JSON.parse(run.stdout);
const collect = (s) => [
  ...(s.specs ?? []),
  ...(s.suites ?? []).flatMap(collect),
];
const specs = collect(report);
const titles = specs.map((s) => s.file + " " + s.title).sort();
if (phase === "green") {
  const before = JSON.parse(readFileSync(red));
  if (
    before.criterion !== criterion ||
    JSON.stringify(before.titles) !== JSON.stringify(titles)
  )
    throw Error("Criterion or test changed. Verify the red phase again.");
}
if (
  report.errors.length ||
  run.status !== (phase === "red" ? 1 : 0) ||
  !qualifies(specs, phase, expected)
) {
  console.error(
    {
      phase,
      expected,
      exit: run.status,
      statuses: specs.flatMap((s) =>
        s.tests.map((t) => t.results.at(-1)?.status),
      ),
    },
    run.stderr,
    report.errors,
    specs.flatMap((s) => s.tests.map((t) => t.results.at(-1)?.error?.message)),
  );
  throw Error("Unexpected result. Phase not recorded.");
}
writeFileSync(
  phase === "red" ? red : green,
  JSON.stringify(
    { criterion, titles, expected, phase, at: new Date(), specs },
    null,
    2,
  ),
);
console.log(phase + " confirmed in " + folder);
