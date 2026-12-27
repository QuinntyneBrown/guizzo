// Regenerate the mocks' index and coverage matrix with the writing-html-mocks
// checker, then point the index at the design system's tokens: the checker
// assumes a copy under docs/mocks/assets. Needs Python 3.

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = ['-B', '.claude/skills/writing-html-mocks/scripts/check_mocks.py', 'docs/mocks', '--write'];
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const python = spawnSync('python3', ['--version']).error ? 'python' : 'python3';
const run = spawnSync(python, args, { encoding: 'utf8' });
if (run.error) throw run.error;

const index = 'docs/mocks/index.html';
writeFileSync(index, readFileSync(index, 'utf8')
  .replace('href="assets/tokens.css"', 'href="../design-system/tokens/tokens.css"'));

// The checker reported the link it had just written; check the corrected tree.
const check = spawnSync(python, args.slice(0, -1), { stdio: 'inherit' });
process.exit(check.status ?? 1);
