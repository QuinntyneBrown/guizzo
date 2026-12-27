// Holds the HTML mocks to the design index and the journeys: every designed
// screen state has a mock, every mock is well formed, self-contained and
// reachable, and every journey maps to mocks. Rendering and keyboard behaviour
// are checked by tests/browser/specs/mocks.spec.mjs.
//
// Traces to: L2-061, L2-064, L2-072

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mocks = path.join(root, 'docs', 'mocks');
const read = (file) => {
  const full = path.resolve(root, file);
  return existsSync(full) ? readFileSync(full, 'utf8').replace(/\r\n?/g, '\n') : '';
};
const walk = (dir) => (existsSync(dir)
  ? readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  })
  : []);

const manifest = JSON.parse(read('docs/mocks/manifest.json') || '{"screens":[]}');
const folders = { page: 'pages', dialog: 'dialogs' };
const files = manifest.screens.flatMap((screen) => screen.states.map((state) => ({
  screen, state, file: path.join(mocks, folders[screen.kind], screen.id, `${state}.html`),
})));
const designed = read('docs/designs.md').split('\n## Screens\n')[1].split('\n## ')[0]
  .split('\n').filter((line) => line.startsWith('| [')).map((line) => {
    const [name, states] = line.slice(1, -1).split('|').map((cell) => cell.trim());
    return { name: /^\[(.+)\]\(/.exec(name)[1], states: states.split(', ') };
  });

/** Targets of every link and state control in a document. */
const targets = (file) => [...read(file).matchAll(/\s(?:href|src|data-href)="([^"]*)"/g)]
  .map((match) => match[1].replaceAll('&amp;', '&'));
const resolve = (from, target) => path.resolve(path.dirname(from), target.split(/[?#]/)[0]);

describe('HTML mocks', () => {
  test('mock every state of every designed screen', () => {
    const mocked = new Set(manifest.screens.flatMap((s) => Object.values(s.design ?? {})));
    const missing = designed.flatMap(({ name, states }) => states
      .map((state) => `${name}: ${state}`).filter((key) => !mocked.has(key)));
    assert.deepEqual(missing, []);
  });

  test('list every file and have every listed file', () => {
    assert.ok(files.length > 150, `${files.length} mocks listed`);
    const listed = new Set(files.map((f) => f.file));
    const onDisk = [...walk(path.join(mocks, 'pages')), ...walk(path.join(mocks, 'dialogs'))];
    assert.deepEqual(files.filter((f) => !existsSync(f.file)).map((f) => f.file), []);
    assert.deepEqual(onDisk.filter((f) => !listed.has(f)), []);
  });

  test('are well formed and use the shared tokens', () => {
    const problems = files.flatMap(({ screen, state, file }) => {
      const html = read(file);
      const count = (pattern) => (html.match(pattern) ?? []).length;
      const checks = {
        doctype: html.startsWith('<!doctype html>'),
        lang: html.includes('<html lang="en"'),
        viewport: html.includes('name="viewport"'),
        title: /<title>[^<]+<\/title>/.test(html),
        'one h1': count(/<h1[\s>]/g) === 1,
        main: count(/<main[\s>]/g) === 1,
        'skip link': html.includes('class="skip-link"'),
        metas: html.includes(`name="mock:screen" content="${screen.id}"`)
          && html.includes(`name="mock:state" content="${state}"`)
          && html.includes(`name="mock:kind" content="${screen.kind}"`),
        tokens: html.includes('design-system/tokens/tokens.css'),
        'mock bar': html.includes('class="mock-bar"'),
      };
      return Object.entries(checks).filter(([, ok]) => !ok)
        .map(([name]) => `${screen.id}/${state}: ${name}`);
    });
    assert.deepEqual(problems, []);
  });

  test('load nothing from the network and have no broken reference', () => {
    const all = [path.join(mocks, 'index.html'), ...files.map((f) => f.file)];
    const problems = all.flatMap((file) => targets(file)
      .filter((t) => !t.startsWith('#'))
      .filter((t) => /^(https?:)?\/\//.test(t) || !existsSync(resolve(file, t)))
      .map((t) => `${path.relative(mocks, file)}: ${t}`));
    assert.deepEqual(problems, []);
    for (const css of walk(path.join(mocks, 'assets')).filter((f) => f.endsWith('.css'))) {
      assert.doesNotMatch(read(css), /url\(\s*['"]?(https?:)?\/\/|@import/, css);
    }
  });

  test('keep colours in the tokens, which match the brand tokens', () => {
    for (const name of ['ui.css', 'mock.css']) {
      const css = read(`docs/mocks/assets/${name}`);
      assert.ok(css, `${name} exists`);
      assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, name);
    }
    const tokens = read('docs/design-system/tokens/tokens.css').toUpperCase();
    const brand = JSON.parse(read('docs/assets/tokens.json')).color;
    for (const value of [...Object.values(brand.light), ...Object.values(brand.dark)]) {
      assert.ok(tokens.includes(value), `tokens.css has ${value}`);
    }
  });

  test('are all reachable from the index', () => {
    const seen = new Set();
    const queue = [path.join(mocks, 'index.html')];
    while (queue.length) {
      const file = queue.pop();
      if (seen.has(file) || !file.endsWith('.html')) continue;
      seen.add(file);
      queue.push(...targets(file).filter((t) => !t.startsWith('#')).map((t) => resolve(file, t)));
    }
    assert.ok(files.length, 'there are mocks');
    assert.deepEqual(files.filter((f) => !seen.has(f.file)).map((f) => f.file), []);
  });

  test('map every journey to mocks', () => {
    const journeys = [...read('docs/journeys.md').matchAll(/^\| (J\d{2}) /gm)].map((m) => m[1]);
    const matrix = read('docs/mocks/README.md').split('\n## Journey coverage\n')[1]?.split('\n## ')[0] ?? '';
    for (const id of journeys) {
      const row = matrix.split('\n').find((line) => line.startsWith(`| ${id} `));
      assert.ok(row, `${id} has a row`);
      const links = [...row.matchAll(/\]\(([^)]+\.html)\)/g)].map((m) => m[1]);
      assert.ok(links.length, `${id} links a mock`);
      for (const link of links) assert.ok(existsSync(path.join(mocks, link)), `${id}: ${link}`);
    }
  });
});
