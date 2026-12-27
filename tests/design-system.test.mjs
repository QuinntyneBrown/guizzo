// Holds the design system to its acceptance criteria (issue 011): one source of
// tokens, passing contrast, a current DTCG export, and mocks that are styled by
// the system. Needs Python 3 for the extracting-design-systems scripts.
//
// Traces to: L2-061, L2-064, L2-066

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const system = path.join(root, 'docs', 'design-system');
const scripts = path.join(root, '.claude', 'skills', 'extracting-design-systems', 'scripts');
const tokensFile = path.join(system, 'tokens', 'tokens.css');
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

/** Run one of the skill's scripts with whichever Python 3 is installed. */
function python(script, ...args) {
  for (const command of ['python3', 'python']) {
    const run = spawnSync(command, ['-B', path.join(scripts, script), ...args], { encoding: 'utf8' });
    if (!run.error) return { status: run.status, output: `${run.stdout}${run.stderr}` };
  }
  throw new Error('Python 3 is needed to run the design system checks');
}

/** Declarations of the first rule whose selector is exactly `selector`. */
function block(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const body = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css.replace(/\/\*[\s\S]*?\*\//g, ''))?.[1];
  return Object.fromEntries([...(body ?? '').matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;]+);/g)]
    .map((match) => [match[1], match[2].trim()]));
}

describe('design tokens', () => {
  const css = read(tokensFile);
  const light = { ...block(css, ':root'), ...block(css, ':root,\n[data-theme="light"]') };
  const dark = block(css, '[data-theme="dark"]');

  test('pass the contrast check in both themes', () => {
    const run = python('check_contrast.py', tokensFile);
    assert.equal(run.status, 0, run.output);
    assert.match(run.output, /Theme: light[\s\S]*Theme: dark/);
  });

  test('apply the same dark theme when the system asks for it', () => {
    assert.ok(Object.keys(dark).length > 20, 'there is a dark theme');
    assert.deepEqual(block(css, ':root:not([data-theme="light"])'), dark);
  });

  test('keep the brand colours', () => {
    const brand = JSON.parse(read('docs/assets/tokens.json')).color;
    const names = {
      background: 'bg-canvas', surface: 'bg-surface', sunken: 'bg-surface-sunken', ink: 'fg-default',
      muted: 'fg-muted', line: 'border-default', control: 'border-strong', primary: 'accent',
      onPrimary: 'fg-on-accent', focus: 'focus-ring', flash: 'flash', highlight: 'highlight',
      onHighlight: 'fg-on-highlight', success: 'success-fg', warning: 'warning-fg', danger: 'danger-fg',
    };
    for (const [theme, scope] of [['light', light], ['dark', { ...light, ...dark }]]) {
      for (const [key, value] of Object.entries(brand[theme])) {
        let resolved = scope[`--color-${names[key]}`];
        while (resolved?.startsWith('var(')) resolved = scope[resolved.slice(4, -1)];
        assert.equal(resolved?.toUpperCase(), value, `${theme} ${key}`);
      }
    }
  });

  test('are exported to a current tokens.json', (t) => {
    const out = path.join(mkdtempSync(path.join(os.tmpdir(), 'guizzo-tokens-')), 'tokens.json');
    t.after(() => rmSync(path.dirname(out), { recursive: true, force: true }));
    const run = python('tokens_to_json.py', tokensFile, '--out', out);
    assert.equal(run.status, 0, run.output);
    assert.equal(read(path.join(system, 'tokens', 'tokens.json')), read(out));
  });
});

describe('the mocks use the design system', () => {
  const mocks = path.join(root, 'docs', 'mocks');
  const pages = walk(mocks).filter((file) => file.endsWith('.html'));
  const sheets = [path.join(system, 'assets', 'components.css'), path.join(mocks, 'assets', 'ui.css'),
    path.join(mocks, 'assets', 'mock.css')];
  const linked = (file) => [...read(file).matchAll(/<link rel="stylesheet" href="([^"]+)"/g)]
    .map((match) => path.resolve(path.dirname(file), match[1]));

  test('for their tokens and component styles', () => {
    assert.ok(pages.length > 200);
    const problems = pages.filter((file) => {
      const links = linked(file);
      const wanted = file === path.join(mocks, 'index.html') ? [tokensFile] : [tokensFile, sheets[0]];
      return !wanted.every((sheet) => links.includes(sheet));
    });
    assert.deepEqual(problems.map((file) => path.relative(mocks, file)), []);
  });

  test('and keep no second copy of the tokens', () => {
    assert.equal(existsSync(path.join(mocks, 'assets', 'tokens.css')), false);
  });

  test('and every token a mock or component reads is defined', () => {
    const defined = new Set([read(tokensFile), ...sheets.map(read)]
      .flatMap((text) => [...text.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1])));
    const used = new Set([...pages.map(read), ...sheets.map(read)]
      .flatMap((text) => [...text.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1])));
    assert.deepEqual([...used].filter((name) => !defined.has(name)).sort(), []);
  });

  test('and every class a mock uses is styled', () => {
    const css = sheets.map(read).join('\n');
    const used = new Set(pages.filter((file) => file !== path.join(mocks, 'index.html'))
      .flatMap((file) => [...read(file).matchAll(/\sclass="([^"]*)"/g)].flatMap((match) => match[1].split(/\s+/)))
      .filter((name) => name && !name.startsWith('lucide')));
    assert.deepEqual([...used].filter((name) => !new RegExp(`\\.${name}(?![\\w-])`).test(css)).sort(), []);
  });
});

const inventory = {
  foundations: ['color', 'typography', 'spacing', 'layout', 'elevation', 'shape', 'motion',
    'iconography', 'theming', 'responsive', 'accessibility', 'content'],
  // What the mocks use, then the skill's core set.
  components: ['allowance-window', 'board', 'bottom-bar', 'brand-mark', 'button-group', 'code-block',
    'date-picker', 'rule-ladder', 'alert', 'avatar', 'badge', 'breadcrumb', 'button', 'card', 'checkbox',
    'chip', 'container-grid-stack', 'description-list', 'dialog', 'divider', 'empty-state', 'error-page',
    'footer', 'form-field', 'form-layout', 'inline-message', 'link', 'list', 'menu', 'pagination',
    'progress-bar', 'radio-group', 'select', 'sidebar-navigation', 'skeleton', 'skip-link', 'spinner',
    'switch', 'table', 'tabs', 'text-field', 'textarea', 'toast', 'tooltip', 'top-bar'],
  patterns: ['forms', 'feedback-and-loading', 'empty-and-error-states', 'navigation-and-page-structure',
    'dialogs-and-overlays', 'data-tables-and-lists', 'notifications', 'content-and-tone'],
};

describe('the design system site', () => {
  test('has a page for every foundation, component and pattern', () => {
    const missing = Object.entries(inventory).flatMap(([folder, names]) => names
      .filter((name) => !existsSync(path.join(system, folder, `${name}.html`)))
      .map((name) => `${folder}/${name}.html`));
    assert.deepEqual(missing, []);
  });

  test("passes the skill's structure, link and tokens-only colour checks", () => {
    const run = python('check_design_system.py', system);
    assert.equal(run.status, 0, run.output);
    assert.match(run.output, /0 errors, 0 warnings/, run.output);
  });

  test('shows every token on exactly one foundation page', () => {
    const tokens = new Set([...read(tokensFile).matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((match) => match[1]));
    const pages = inventory.foundations.map((name) => read(path.join(system, 'foundations', `${name}.html`)));
    const problems = [...tokens].flatMap((token) => {
      const count = pages.filter((html) => html.includes(`data-token="${token}"`)).length;
      return count === 1 ? [] : [`${token}: on ${count} pages`];
    });
    assert.deepEqual(problems, []);
  });
});
