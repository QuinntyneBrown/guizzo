import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkIssues, checkLinks, checkRequiredFiles, checkSkills } from '../scripts/docs-integrity.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function fixture(t, files) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'guizzo-docs-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), content);
  }
  return root;
}

const steps = (mark) => Array.from({ length: 8 }, (_, i) => `- [${mark}] ${i + 1}. Step`).join('\n');
const slice = (number, { status = 'Open', mark = ' ', effort = ' · **Effort:** 1 day' } = {}) =>
  `# ${number} — Title\n\n**Status:** ${status} · **Type:** Slice · **Journey:** n/a${effort}\n\n## Definition of done\n\n${steps(mark)}\n`;
const index = (...names) => names.map((name) => `- [${name}](${name})`).join('\n');
const issueRepo = (issues, listed = Object.keys(issues)) => ({
  'docs/issues/README.md': index(...listed),
  'docs/issues/TEMPLATE.md': slice('NNN'),
  ...Object.fromEntries(Object.entries(issues).map(([name, body]) => [`docs/issues/${name}`, body])),
});

describe('issue integrity rejects broken issues', () => {
  test('a valid set has no problems, including CRLF files', (t) => {
    const root = fixture(t, issueRepo({ '001-a.md': slice('001').replaceAll('\n', '\r\n') }));
    assert.deepEqual(checkIssues(root), []);
  });

  const cases = [
    ['no issues at all', issueRepo({}), /no numbered issues/],
    ['a gap in numbering', issueRepo({ '001-a.md': slice('001'), '003-c.md': slice('003') }), /expected 002/],
    ['a bad file name', issueRepo({ '001-a.md': slice('001'), 'notes.md': '# Notes' }), /notes\.md: file name/],
    ['a title number mismatch', issueRepo({ '001-a.md': slice('002') }), /title/],
    ['a missing status line', issueRepo({ '001-a.md': '# 001 — Title\n' }), /exactly one \*\*Status:\*\*/],
    ['two status lines', issueRepo({ '001-a.md': `${slice('001')}\n**Status:** Open\n` }), /exactly one \*\*Status:\*\*/],
    ['an unknown status', issueRepo({ '001-a.md': slice('001', { status: 'Started' }) }), /Status must be/],
    ['a slice without effort', issueRepo({ '001-a.md': slice('001', { effort: '' }) }), /Effort/],
    ['a slice missing a definition-of-done step', issueRepo({ '001-a.md': slice('001').replace('- [ ] 8. Step', '') }), /steps 1-8/],
    ['a completed issue with open items', issueRepo({ '001-a.md': slice('001', { status: 'Completed' }) }), /unchecked/],
    ['an issue missing from the index', issueRepo({ '001-a.md': slice('001') }, []), /not linked/],
  ];
  for (const [name, files, expected] of cases) {
    test(name, (t) => {
      assert.match(checkIssues(fixture(t, files)).join('\n'), expected);
    });
  }
});

describe('documentation checks reject broken documentation', () => {
  test('broken relative links are reported; external, anchor, fenced and template links are not', (t) => {
    const root = fixture(t, {
      'README.md': '[gone](docs/gone.md) [web](https://example.com) [here](#top)\n```\n[x](nope.md)\n```\n',
      'AGENTS.md': '[ok](README.md#top)',
      'docs/issues/TEMPLATE.md': '[later](../specs/L2.md)',
    });
    assert.deepEqual(checkLinks(root), ['README.md: broken link docs/gone.md']);
  });

  test('missing, empty and incomplete required files are reported', (t) => {
    const root = fixture(t, { 'AGENTS.md': '  \n', 'docs/project-brief.md': '# Brief' });
    const problems = checkRequiredFiles(root).join('\n');
    assert.match(problems, /AGENTS\.md: empty/);
    assert.match(problems, /docs\/definition-of-done\.md: missing/);
    assert.match(problems, /docs\/project-brief\.md: must contain "https:\/\/github\.com\/QuinntyneBrown\/guizzo"/);
  });

  test('a skill without matching frontmatter is reported', (t) => {
    const root = fixture(t, {
      '.agents/skills/one/SKILL.md': '---\nname: two\ndescription: x\n---\n',
      '.claude/skills/one/notes.md': 'x',
    });
    const problems = checkSkills(root).join('\n');
    assert.match(problems, /\.agents\/skills\/one: name/);
    assert.match(problems, /\.claude\/skills\/one: missing SKILL\.md/);
  });
});

describe('this repository', () => {
  test('has its foundation documents', () => assert.deepEqual(checkRequiredFiles(repoRoot), []));
  test('has consistent numbered issues', () => assert.deepEqual(checkIssues(repoRoot), []));
  test('has no broken documentation links', () => assert.deepEqual(checkLinks(repoRoot), []));
  test('has loadable bundled skills', () => assert.deepEqual(checkSkills(repoRoot), []));
});
