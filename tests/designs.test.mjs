// Holds the design index to the journeys and requirements: each screen has a
// direct Magic Patterns link and lists its states, and every journey and L2 is
// either covered by a screen or recorded as having no interface. It checks the
// index only; it cannot see the designs themselves.
//
// Traces to: L2-061, L2-072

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

const index = read('docs/designs.md');
const PROJECT = 'https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi';
const section = (title) => index.split(`\n## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
const rows = (title) => section(title).split('\n')
  .filter((line) => line.startsWith('|'))
  .slice(2)
  .map((line) => line.slice(1, -1).split('|').map((cell) => cell.trim()));
const screens = new Map(rows('Screens').map(([name, states]) => {
  const [, label, link] = /^\[(.+)\]\((.+)\)$/.exec(name) ?? [];
  return [label, { link, states }];
}));

const ids = (text, pattern) => [...new Set([...text.matchAll(pattern)].map((m) => m[1]))].sort();

describe('design index', () => {
  test('links every screen directly and lists its states', () => {
    assert.ok(screens.size >= 15, `${screens.size} screens indexed`);
    for (const [name, { link, states }] of screens) {
      assert.match(link ?? '', new RegExp(`^${PROJECT.replaceAll('.', '\\.')}\\?file=\\w{22}$`), name);
      assert.ok(states, `${name} lists no state`);
    }
    assert.equal(new Set([...screens.values()].map((s) => s.link)).size, screens.size, 'links are distinct');
  });

  for (const [title, file, pattern, heading] of [
    ['journey', 'docs/journeys.md', /^\| (J\d{2}) /gm, 'Journey coverage'],
    ['L2 requirement', 'docs/specs/L2.md', /^## (L2-\d{3}):/gm, 'Requirement coverage'],
  ]) {
    test(`covers every ${title} with an indexed screen or records why not`, () => {
      const covered = rows(heading);
      assert.deepEqual(covered.map(([id]) => id).sort(), ids(read(file), pattern));
      for (const [id, where] of covered) {
        if (where.startsWith('No interface: ')) continue;
        const named = where.split('; ').map((part) => part.split(':')[0]);
        for (const name of named) assert.ok(screens.has(name), `${id} names unknown screen "${name}"`);
        for (const part of where.split('; ')) {
          const [name, states = ''] = part.split(': ');
          const known = screens.get(name).states.split(', ');
          for (const state of states.split(', ').filter(Boolean)) {
            assert.ok(known.includes(state), `${id}: ${name} has no state "${state}"`);
          }
        }
      }
    });
  }

  test('records the widths, themes, checks and gaps', () => {
    for (const needle of ['360', '768', '1280', 'Light', 'Dark', 'keyboard focus']) {
      assert.ok(section('Verification').includes(needle), `Verification mentions ${needle}`);
    }
    assert.match(section('Not verified'), /^- /m);
  });
});
