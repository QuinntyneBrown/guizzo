// Holds docs/journeys.md to a table-only format and to the requirements: stable
// identifiers, short descriptions, valid figures and every L2 placed in a
// journey or named as cross-cutting. It checks documents only; completion
// figures still need evidence.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => {
  const full = path.join(root, file);
  return existsSync(full) ? readFileSync(full, 'utf8').replace(/\r\n?/g, '\n') : '';
};

const lines = read('docs/journeys.md').trimEnd().split('\n');
const cells = (line) => line.slice(1, -1).split('|').map((cell) => cell.trim());
const rows = lines.slice(2).map(cells);
const ids = rows.map(([name]) => /^(J\d{2}) \S/.exec(name)?.[1]);

describe('journeys', () => {
  test('is a Markdown table and nothing else', () => {
    assert.ok(rows.length > 0, 'docs/journeys.md has rows');
    for (const line of lines) assert.match(line, /^\|.*\|$/);
    assert.deepEqual(cells(lines[0]), ['Name', 'Description', 'Completion %', 'Effort (days)']);
    assert.match(lines[1], /^(\| *:?-+:? *){4}\|$/);
  });

  test('gives every row a unique identifier and valid values', () => {
    for (const [i, row] of rows.entries()) {
      assert.equal(row.length, 4, `row ${i + 1} needs four cells`);
      const [name, description, completion, effort] = row;
      assert.ok(ids[i], `${name}: name must start with a Jnn identifier`);
      const words = description.split(/\s+/).filter(Boolean).length;
      assert.ok(words >= 1 && words <= 12, `${name}: description has ${words} words`);
      assert.match(completion, /^(100|[1-9]?\d)%$/, `${name}: completion`);
      assert.match(effort, /^\d+(\.5)?$/, `${name}: effort`);
      assert.ok(Number(effort) > 0, `${name}: effort must be above zero`);
    }
    assert.equal(new Set(ids).size, ids.length, 'identifiers are unique');
  });

  test('places every L2 requirement in a journey or names it as cross-cutting', () => {
    const map = read('docs/specs/journey-coverage.md');
    const mapped = [...map.matchAll(/^\| (J\d{2}) \| (L2-[^|]+?) \|$/gm)];
    assert.deepEqual(mapped.map((m) => m[1]).sort(), [...ids].sort(), 'one mapping per journey');
    const shared = /^Cross-cutting: (.+)$/m.exec(map)?.[1] ?? '';
    const placed = new Set([...mapped.map((m) => m[2]), shared].join(' ').match(/L2-\d{3}/g));
    const defined = [...read('docs/specs/L2.md').matchAll(/^## (L2-\d{3}):/gm)].map((m) => m[1]);
    assert.deepEqual([...placed].sort(), defined);
  });

  test('knows every journey that an issue names', () => {
    const used = readdirSync(path.join(root, 'docs/issues'))
      .filter((file) => /^\d{3}-/.test(file))
      .flatMap((file) => /^\*\*Status:.*\*\*Journey:\*\* (J\d{2})/m.exec(read(`docs/issues/${file}`))?.[1] ?? []);
    assert.deepEqual(used.filter((id) => !ids.includes(id)), []);
  });
});
