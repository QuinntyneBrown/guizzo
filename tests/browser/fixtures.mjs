// Temporary repositories for the browser tests. Each is deleted after its test.

import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base } from '@playwright/test';
import { createServer } from '../../tools/issues-viewer/server.mjs';
import { IssuesViewerPage } from './pages/issues-viewer.page.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const viewerPage = 'tools/issues-viewer/index.html';

export function write(root, name, content) {
  mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
  writeFileSync(path.join(root, name), content);
}

async function listen(root) {
  const server = createServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const close = () => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  });
  return { url, close };
}

export const test = base.extend({
  viewer: async ({ page }, use) => {
    await use(new IssuesViewerPage(page));
  },

  /** Serve a temporary repository holding `files`; resolves to { root, url }. */
  serve: async ({}, use) => {
    const open = [];
    await use(async (files = {}) => {
      const root = mkdtempSync(path.join(os.tmpdir(), 'guizzo-viewer-'));
      mkdirSync(path.join(root, path.dirname(viewerPage)), { recursive: true });
      copyFileSync(path.join(repoRoot, viewerPage), path.join(root, viewerPage));
      for (const [name, content] of Object.entries(files)) write(root, name, content);
      const server = await listen(root);
      open.push({ root, server });
      return { root, url: server.url };
    });
    for (const { root, server } of open) {
      await server.close();
      rmSync(root, { recursive: true, force: true });
    }
  },

  /** The real checkout, read only. */
  repository: async ({}, use) => {
    const server = await listen(repoRoot);
    await use(server.url);
    await server.close();
  },
});

export { expect } from '@playwright/test';
