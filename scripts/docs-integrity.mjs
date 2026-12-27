// Documentation, issue and skill integrity checks run by `npm test`.
// Each check takes a repository root and returns a list of problems.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseIssueMeta } from '../tools/issues-viewer/issues-viewer-handler.mjs';

// Required file -> text it must contain.
const REQUIRED_FILES = {
  'AGENTS.md': ['docs/definition-of-done.md', 'npm test'],
  'CLAUDE.md': ['@AGENTS.md'],
  'GEMINI.md': ['@AGENTS.md'],
  'README.md': [
    'Guizzo',
    '## Status',
    '## Prerequisites',
    '## Setup',
    '## Local development',
    '## Testing',
    '## Documentation',
    '## Contributing',
    'npm run issues',
    'npm test',
  ],
  'docs/project-brief.md': [
    'https://github.com/QuinntyneBrown/guizzo',
    '## Product',
    '## Core loop',
    '## Proof',
  ],
  'docs/definition-of-done.md': ['npm test', 'ATDD'],
  'docs/issues/README.md': [],
  'docs/issues/TEMPLATE.md': ['**Status:**', '## Definition of done'],
  'docs/issues/001-guizzo.md': ['**Type:** Epic'],
  'docs/designs.md': ['https://www.magicpatterns.com/os/pfQA88nTSZTckYC6pJYfzi'],
};

const read = (root, file) => readFileSync(path.join(root, file), 'utf8').replace(/\r\n?/g, '\n');
const withoutFences = (text) => text.replace(/^\s*(```|~~~)[\s\S]*?^\s*\1/gm, '');

export function checkRequiredFiles(root) {
  return Object.entries(REQUIRED_FILES).flatMap(([file, needles]) => {
    if (!existsSync(path.join(root, file))) return [`${file}: missing`];
    const text = read(root, file);
    if (!text.trim()) return [`${file}: empty`];
    return needles
      .filter((needle) => !text.includes(needle))
      .map((needle) => `${file}: must contain "${needle}"`);
  });
}

export function checkIssues(root) {
  const dir = path.join(root, 'docs', 'issues');
  const problems = [];
  const files = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md' && f !== 'TEMPLATE.md').sort()
    : [];
  if (files.length === 0) return ['docs/issues: no numbered issues'];
  const index = existsSync(path.join(dir, 'README.md')) ? read(root, 'docs/issues/README.md') : '';

  let expected = 1;
  for (const file of files) {
    const report = (message) => problems.push(`${file}: ${message}`);
    const number = /^(\d{3})-[a-z0-9]+(-[a-z0-9]+)*\.md$/.exec(file)?.[1];
    if (!number) {
      report('file name must be NNN-short-slug.md');
      continue;
    }
    const wanted = String(expected).padStart(3, '0');
    if (number !== wanted) report(`number out of sequence, expected ${wanted}`);
    expected = Number(number) + 1;
    if (!index.includes(`](${file})`)) report('not linked from docs/issues/README.md');

    const text = read(root, `docs/issues/${file}`);
    const prose = withoutFences(text);
    if (!prose.startsWith(`# ${number} — `)) report(`title must start "# ${number} — "`);
    if (prose.split('\n').filter((line) => line.includes('**Status:**')).length !== 1) {
      report('needs exactly one **Status:** line');
      continue;
    }

    const issue = parseIssueMeta(file, text);
    const field = (name) => new RegExp(`\\*\\*${name}:\\*\\* ([^·]+?)(?: ·|$)`).exec(issue.metaLine)?.[1];
    if (!['Open', 'Completed'].includes(field('Status'))) report('Status must be Open or Completed');
    if (!['Slice', 'Epic'].includes(field('Type'))) report('Type must be Slice or Epic');
    if (!/^(J\d{2}|n\/a)$/.test(field('Journey') ?? '')) report('Journey must be Jxx or n/a');
    if (field('Type') === 'Slice') {
      if (!/^\d+(\.\d+)? days?$/.test(field('Effort') ?? '')) report('Effort must be a number of days');
      const found = [...prose.matchAll(/^- \[[ x]\] (\d)\. /gm)].map((m) => m[1]).join('');
      if (found !== '12345678') report('definition of done must list steps 1-8');
    }
    if (field('Status') === 'Completed' && issue.uncheckedCount > 0) {
      report('completed issue has unchecked items');
    }
  }
  return problems;
}

function markdownFiles(root, relative) {
  const full = path.join(root, relative);
  if (!existsSync(full)) return [];
  if (statSync(full).isFile()) return [relative];
  return readdirSync(full).flatMap((name) => markdownFiles(root, `${relative}/${name}`))
    .filter((file) => file.endsWith('.md'));
}

export function checkLinks(root) {
  // TEMPLATE.md links to documents that each new issue has yet to name.
  const files = ['README.md', 'AGENTS.md', 'docs']
    .flatMap((entry) => markdownFiles(root, entry))
    .filter((file) => file !== 'docs/issues/TEMPLATE.md');
  return files.flatMap((file) => {
    const prose = withoutFences(read(root, file)).replace(/`[^`\n]*`/g, '');
    return [...prose.matchAll(/\]\(([^)\s]+)\)/g)]
      .map((match) => match[1])
      .filter((link) => !/^([a-z][a-z0-9+.-]*:|#)/i.test(link))
      .filter((link) => !existsSync(path.join(root, path.dirname(file), link.split('#')[0])))
      .map((link) => `${file}: broken link ${link}`);
  });
}

export function checkSkills(root) {
  return ['.agents/skills', '.claude/skills'].flatMap((base) => {
    const dir = path.join(root, base);
    if (!existsSync(dir)) return [`${base}: missing`];
    return readdirSync(dir).flatMap((name) => {
      const skill = `${base}/${name}`;
      if (!existsSync(path.join(root, skill, 'SKILL.md'))) return [`${skill}: missing SKILL.md`];
      const header = /^---\n([\s\S]*?)\n---/.exec(read(root, `${skill}/SKILL.md`))?.[1] ?? '';
      const problems = [];
      if (/^name:\s*["']?([^"'\n]+?)["']?\s*$/m.exec(header)?.[1] !== name) {
        problems.push(`${skill}: name must match its folder`);
      }
      if (!/^description:\s*\S/m.test(header)) problems.push(`${skill}: missing description`);
      return problems;
    });
  });
}
