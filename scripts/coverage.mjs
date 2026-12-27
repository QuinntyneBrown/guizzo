export function gaps(markdown, specs) {
  const passed = new Set(
    specs
      .filter(
        (s) =>
          s.ok &&
          s.tests.length &&
          s.tests.every((t) => t.results.at(-1)?.status === "passed"),
      )
      .flatMap((s) => s.title.match(/L2-\d{3}#\d+\b/g) ?? []),
  );
  return markdown
    .split(/^## (?=L2-)/m)
    .slice(1)
    .flatMap((section) => {
      const id = section.slice(0, 6);
      const missing = [...section.matchAll(/^(\d+)\. /gm)]
        .map((m) => id + "#" + m[1])
        .filter((key) => !passed.has(key));
      if (!section.includes("**Status:** Done"))
        missing.push(id + " unfinished");
      return missing;
    });
}
