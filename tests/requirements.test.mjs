// Holds docs/specs/ to its own structure and to the product brief: numbering,
// L2-to-L1 tracing, coverage of every brief clause, the integration contract
// test cases and the recorded assumptions. It checks documents only.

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

const l1 = read('docs/specs/L1.md');
const l2 = read('docs/specs/L2.md');
const coverage = read('docs/specs/coverage.md');
const brief = read('docs/project-brief.md');

const STATUS = /^\*\*Status:\*\* (Not started|In progress|Done)$/m;

// "## L2-001: Title" blocks, each running to the next "## " heading.
function blocks(text, level) {
  return text.split(/^(?=## )/m)
    .map((body) => ({ id: new RegExp(`^## (${level}-\\d{3}): \\S`).exec(body)?.[1], body }))
    .filter((block) => block.id);
}

const high = blocks(l1, 'L1');
const detailed = blocks(l2, 'L2');
const sequence = (level, count) =>
  Array.from({ length: count }, (_, i) => `${level}-${String(i + 1).padStart(3, '0')}`);
const parentOf = (block) => [...block.body.matchAll(/^\*\*Traces to:\*\* (.+)$/gm)].map((m) => m[1].trim());

describe('requirements structure', () => {
  test('numbers L1 and L2 in sequence', () => {
    assert.ok(high.length > 0, 'docs/specs/L1.md has requirements');
    assert.ok(detailed.length > 0, 'docs/specs/L2.md has requirements');
    assert.deepEqual(high.map((b) => b.id), sequence('L1', high.length));
    assert.deepEqual(detailed.map((b) => b.id), sequence('L2', detailed.length));
  });

  test('traces every L2 to exactly one existing L1', () => {
    const known = new Set(high.map((b) => b.id));
    for (const block of detailed) {
      const parents = parentOf(block);
      assert.equal(parents.length, 1, `${block.id} needs one Traces to line`);
      assert.ok(known.has(parents[0]), `${block.id} traces to unknown ${parents[0]}`);
    }
  });

  test('covers every L1 with at least one L2', () => {
    const used = new Set(detailed.flatMap(parentOf));
    assert.deepEqual(high.map((b) => b.id).filter((id) => !used.has(id)), []);
  });

  test('records an implementation status on every requirement', () => {
    for (const { id, body } of [...high, ...detailed]) assert.match(body, STATUS, id);
  });

  test('gives every L2 numbered Given/when/then criteria', () => {
    for (const { id, body } of detailed) {
      const criteria = [...body.matchAll(/^(\d+)\. (.+)$/gm)];
      assert.ok(criteria.length > 0, `${id} has no criteria`);
      criteria.forEach(([, number, text], i) => {
        assert.equal(Number(number), i + 1, `${id} criterion numbering`);
        assert.match(text, /^Given .+, when .+, then .+/, `${id}.${number}`);
      });
    }
  });

  test('uses no optional wording', () => {
    assert.doesNotMatch(`${l1}\n${l2}`, /\b(should|might|may)\b/i);
  });

  test('covers every integration contract test case', () => {
    const cases = [...read('docs/integration-contracts.md').matchAll(/^\| (CT-\d{2}) \|/gm)].map((m) => m[1]);
    assert.equal(cases.length, 16);
    assert.deepEqual(cases.filter((id) => !l2.includes(id)), []);
  });

  test('defines every assumption it cites and cites every one it defines', () => {
    const defined = [...l1.matchAll(/^\| (A-\d{2}) \|/gm)].map((m) => m[1]);
    const cited = new Set([...l2.matchAll(/\bA-\d{2}\b/g)].map((m) => m[0]));
    assert.ok(defined.length > 0, 'assumptions are recorded');
    assert.equal(new Set(defined).size, defined.length, 'assumption IDs are unique');
    assert.deepEqual([...cited].sort(), [...defined].sort());
  });
});

describe('brief coverage', () => {
  // | “clause copied from the brief” | L2-001, L2-002 |
  const rows = [...coverage.matchAll(/^\| `([^`]+)` \| (L2-[^|]+?) \|$/gm)]
    .map(([, clause, ids]) => ({ clause, ids: ids.split(', ') }));
  const flat = (text) => text.replace(/\s+/g, ' ').trim();
  const prose = flat(brief.replace(/^(#|Repository:).*$/gm, '').replace(/^\d+\. /gm, ''));

  test('maps only text that is in the brief, to requirements that exist', () => {
    assert.ok(rows.length > 0, 'docs/specs/coverage.md has rows');
    const known = new Set(detailed.map((b) => b.id));
    for (const { clause, ids } of rows) {
      assert.ok(prose.includes(clause), `not in the brief: ${clause}`);
      for (const id of ids) assert.ok(known.has(id), `unknown ${id} for: ${clause}`);
    }
  });

  test('leaves no part of the brief unmapped', () => {
    let rest = prose;
    for (const { clause } of [...rows].sort((a, b) => b.clause.length - a.clause.length)) {
      rest = rest.replace(clause, ' | ');
    }
    const unmapped = rest.split('|')
      .map((part) => part.replace(/\b(and|or|then)\b/gi, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim())
      .filter(Boolean);
    assert.deepEqual(unmapped, []);
  });

  test('maps every L2 to some part of the brief or names it as a constraint', () => {
    const mapped = new Set(rows.flatMap((row) => row.ids));
    const constraints = new Set((/^Constraints from other sources: (.+)$/m.exec(coverage)?.[1] ?? '').match(/L2-\d{3}/g));
    assert.deepEqual(detailed.map((b) => b.id).filter((id) => !mapped.has(id) && !constraints.has(id)), []);
  });
});
