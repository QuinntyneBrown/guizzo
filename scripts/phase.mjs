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
