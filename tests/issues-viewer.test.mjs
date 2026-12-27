import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('npm run issues starts a loopback viewer that lists the repository issues', async (t) => {
  const { scripts } = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  assert.equal(scripts.issues, 'node tools/issues-viewer/server.mjs');

  const child = spawn(process.execPath, ['tools/issues-viewer/server.mjs'], {
    cwd: repoRoot,
    env: { ...process.env, PORT: '0' },
  });
  t.after(() => child.kill());
  const url = await new Promise((resolve, reject) => {
    child.stdout.on('data', (data) => resolve(/http:\/\/127\.0\.0\.1:\d+\//.exec(data)?.[0]));
    child.on('exit', (code) => reject(new Error(`server exited with ${code}`)));
  });

  const { issues } = await (await fetch(`${url}api/issues`)).json();
  const numbers = issues.map((issue) => issue.number).filter(Boolean);
  assert.deepEqual(numbers.slice(0, 2), ['001', '002']);
  assert.ok(!issues.some((issue) => issue.filename === 'TEMPLATE.md'));
});
