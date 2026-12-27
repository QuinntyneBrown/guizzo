import assert from "node:assert/strict";

export function verify(source, dependencies, exists) {
  for (const name of Object.keys(dependencies))
    assert.doesNotMatch(name, /tailwind|unocss|windicss|tachyons|primeflex/i);
  if (!/@Component\s*\(/.test(source)) return;
  assert.doesNotMatch(source, /\b(template|styles)\s*:/);
  for (const [key, suffix] of [
    ["templateUrl", ".html"],
    ["styleUrl", ".scss"],
  ]) {
    const ref = source.match(new RegExp(key + "\\s*:\\s*['\"]([^'\"]+)"))?.[1];
    assert.ok(ref?.endsWith(suffix) && exists(ref), "Missing " + key);
  }
}
