export function qualifies(specs, phase, expected) {
  const results = specs.flatMap((s) => s.tests.map((t) => t.results.at(-1)));
  if (!results.length) return false;
  if (phase === "green") return results.every((r) => r?.status === "passed");
  return (
    phase === "red" &&
    !!expected &&
    results.every(
      (r) => r?.status === "failed" && r.error?.message?.includes(expected),
    )
  );
}

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export function fingerprint(files, read = readFileSync) {
  const hash = createHash("sha256");
  for (const name of [...files].sort()) {
    hash.update(JSON.stringify([name, createHash("sha256").update(read(name)).digest("hex")]));
  }
  return hash.digest("hex");
}
