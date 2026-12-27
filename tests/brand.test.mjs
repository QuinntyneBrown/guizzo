// Holds the brand assets to their tokens: every SVG exists and is named for
// Guizzo, and every text, control and focus colour pair meets WCAG 2.2 AA in
// both themes. It checks files only, not the rendered designs.
//
// Traces to: L2-061, L2-064

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => {
  const full = path.join(root, file);
  return existsSync(full) ? readFileSync(full, 'utf8').replace(/\r\n?/g, '\n') : '';
};

const tokens = JSON.parse(read('docs/assets/tokens.json') || '{"color":{"light":{},"dark":{}}}');

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const TEXT = ['ink', 'muted', 'primary', 'success', 'warning', 'danger'];
const SURFACES = ['background', 'surface', 'sunken'];
const PAIRS = [
  ...TEXT.flatMap((fg) => SURFACES.map((bg) => [fg, bg, 4.5])),
  ['onPrimary', 'primary', 4.5],
  ['onHighlight', 'highlight', 4.5],
  ...SURFACES.flatMap((bg) => [['control', bg, 3], ['focus', bg, 3]]),
];

describe('brand', () => {
  for (const theme of ['light', 'dark']) {
    test(`${theme} colour pairs meet WCAG AA`, () => {
      const colour = tokens.color[theme];
      const failures = PAIRS.filter(([fg, bg, min]) =>
        !colour[fg] || !colour[bg] || contrast(colour[fg], colour[bg]) < min,
      ).map(([fg, bg, min]) => `${fg} on ${bg} needs ${min}:1`);
      assert.deepEqual(failures, []);
    });
  }

  for (const file of ['guizzo-mark.svg', 'guizzo-wordmark.svg', 'logo-light.svg', 'logo-dark.svg']) {
    test(`${file} is a self-contained Guizzo asset`, () => {
      const svg = read(`docs/assets/${file}`);
      assert.match(svg, /<title[^>]*>Guizzo<\/title>/);
      assert.doesNotMatch(svg, /<text|@import|url\(http|href=/, 'no fonts or remote files');
    });
  }

  test('the brand guide states every token', () => {
    const guide = read('docs/brand.md');
    for (const theme of ['light', 'dark']) {
      const values = Object.values(tokens.color[theme]);
      assert.ok(values.length > 0, `${theme} has colours`);
      for (const value of values) assert.ok(guide.includes(value), `docs/brand.md names ${value}`);
    }
  });
});
