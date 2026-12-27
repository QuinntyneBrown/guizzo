import test from "node:test";
import assert from "node:assert/strict";
import { gaps } from "../scripts/coverage.mjs";

test("L2-073 incomplete or skipped proof cannot satisfy the completion gate", () => {
  const spec = "## L2-001: Goal\n**Status:** Done\n1. Save\n2. Read";
  assert.deepEqual(
    gaps(spec, [
      {
        title: "L2-001#1",
        ok: true,
        tests: [{ results: [{ status: "passed" }] }],
      },
      {
        title: "L2-001#2",
        ok: true,
        tests: [{ results: [{ status: "skipped" }] }],
      },
    ]),
    ["L2-001#2"],
  );
});
test("only explicit matched failures start a red phase, and skipped scenarios never pass", async () => {
  const { qualifies } = await import("../scripts/phase.mjs");
  const spec = (status, message) => ({
    title: "L2-057#1 unreachable",
    tests: [{ results: [{ status, error: { message } }] }],
  });
  assert.equal(
    qualifies([spec("failed", "expected retry")], "red", "expected retry"),
    true,
  );
  assert.equal(
    qualifies([spec("failed", "browser crashed")], "red", "expected retry"),
    false,
  );
  assert.equal(qualifies([spec("skipped", "")], "green"), false);
  assert.equal(qualifies([], "green"), false);
  assert.equal(qualifies([spec("passed", "")], "green"), true);
});
