import path from 'node:path';
import { pathToFileURL } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, write } from '../fixtures.mjs';

const slice = ({ number, title, status = 'Open', mark = ' ', notes = '' }) => `# ${number} — ${title}

**Status:** ${status} · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

See the [brief](../brief.md).

## Definition of done

- [x] 1. Criteria recorded
- [${mark}] 2. Tests pass

## Notes

${notes}
`;

const EPIC = `# 001 — Sample epic

**Status:** Open · **Type:** Epic · **Journey:** n/a

- [ ] [Child one](002-first.md)
`;

const issues = () => ({
  'docs/brief.md': '# Sample brief\n',
  'docs/issues/README.md': '# Index\n',
  'docs/issues/TEMPLATE.md': '# NNN — Title\n',
  'docs/issues/001-epic.md': EPIC,
  'docs/issues/002-first.md': slice({ number: '002', title: 'First step', status: 'Completed', mark: 'x' }),
  'docs/issues/003-second.md': slice({
    number: '003',
    title: 'Second step',
    notes: 'Depends on [002 — First step](002-first.md).',
  }),
});

test.describe('empty state', () => {
  test('a repository without an issues folder says there are none', async ({ serve, viewer }) => {
    const { url } = await serve();
    await viewer.open(url);
    await expect(viewer.rail).toContainText('No issues yet.');
    await expect(viewer.document).toContainText('No issues found in docs/issues/.');
  });

  test('an index and template alone still count as no issues', async ({ serve, viewer }) => {
    const { url } = await serve({
      'docs/issues/README.md': '# Index\n',
      'docs/issues/TEMPLATE.md': '# NNN — Title\n',
    });
    await viewer.open(url);
    await expect(viewer.rows).toHaveCount(1);
    await expect(viewer.row('Index')).toContainText('Overview');
    await expect(viewer.rail).toContainText('No issues yet.');
    await expect(viewer.stat('Slices complete')).toHaveText('0 / 0 (0%)');
  });
});

test('a sample meta line in the index does not tag the index', async ({ serve, viewer }) => {
  const { url } = await serve({
    'docs/issues/README.md': '# Index\n\n`**Status:** Open · **Journey:** J01 · **Effort:** 1 day`\n',
  });
  await viewer.open(url);
  await expect(viewer.row('Index')).toHaveText('IndexOverview');
});

test.describe('issues', () => {
  test('detail shows the issue, its checklist and linked documents', async ({ serve, viewer }) => {
    const { url } = await serve(issues());
    await viewer.open(url);
    await viewer.select('Second step');
    await expect(viewer.heading('003 — Second step')).toBeVisible();
    await expect(viewer.document).toContainText('docs/issues/003-second.md');
    await expect(viewer.checkbox('Done')).toHaveCount(1);
    await expect(viewer.checkbox('Not done')).toHaveCount(1);
    await viewer.follow('brief');
    await expect(viewer.heading('Sample brief')).toBeVisible();
    await viewer.backButton.click();
    await expect(viewer.heading('003 — Second step')).toBeVisible();
  });

  test('a dependency link opens the issue it depends on', async ({ serve, viewer }) => {
    const { url } = await serve(issues());
    await viewer.open(url);
    await viewer.select('Second step');
    await viewer.follow('002 — First step');
    await expect(viewer.heading('002 — First step')).toBeVisible();
    await expect(viewer.document).toContainText('Status: Completed');
    await viewer.backButton.click();
    await expect(viewer.heading('003 — Second step')).toBeVisible();
  });

  test('status labels and filters separate open, completed and epics', async ({ serve, viewer }) => {
    const { url } = await serve(issues());
    await viewer.open(url);
    await expect(viewer.row('First step')).toContainText('Completed');
    await expect(viewer.row('Second step')).toContainText('Open');
    await expect(viewer.row('Sample epic')).toContainText('Epic');
    await viewer.filter('Completed');
    await expect(viewer.rows).toHaveText([/First step/]);
    await viewer.filter('Open');
    await expect(viewer.rows).toHaveText([/Sample epic/, /Second step/]);
    await viewer.hideEpics();
    await expect(viewer.rows).toHaveText([/Second step/]);
  });

  test('completion totals count slices and follow file changes', async ({ serve, viewer }) => {
    const { root, url } = await serve(issues());
    const live = viewer.page.waitForResponse((response) => response.url().endsWith('/api/events'));
    await viewer.open(url);
    await live;
    await expect(viewer.stat('Slices complete')).toHaveText('1 / 2 (50%)');
    await expect(viewer.stat('Effort done')).toHaveText('1 / 2 days');
    await expect(viewer.stat('Checklist')).toHaveText('3 / 4');
    await expect(viewer.row('Second step')).toContainText('1/2');
    write(root, 'docs/issues/003-second.md',
      slice({ number: '003', title: 'Second step', status: 'Completed', mark: 'x' }));
    await expect(viewer.stat('Slices complete')).toHaveText('2 / 2 (100%)');
    await expect(viewer.progress).toHaveAttribute('aria-valuenow', '100');
    await expect(viewer.row('Second step')).toContainText('Completed');
  });
});

test.describe('presentation', () => {
  test('is a styled Guizzo page with no missing files', async ({ serve, viewer, page }) => {
    const failed = [];
    page.on('response', (response) => response.status() >= 400 && failed.push(response.url()));
    const { url } = await serve(issues());
    await viewer.open(url);
    await viewer.select('Second step');
    await expect(page).toHaveTitle('Second step · Guizzo Issues');
    await expect(viewer.banner).toContainText('Guizzo');
    await expect(page.locator('body')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect(failed).toEqual([]);
  });

  for (const width of [360, 768, 1280]) {
    test(`fits ${width}px and opens an issue from the keyboard`, async ({ serve, viewer, page }) => {
      await page.setViewportSize({ width, height: 800 });
      const { url } = await serve(issues());
      await viewer.open(url);
      await viewer.row('Second step').focus();
      await page.keyboard.press('Enter');
      await expect(viewer.heading('003 — Second step')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  for (const colorScheme of ['light', 'dark']) {
    test(`passes automated WCAG A and AA checks in the ${colorScheme} theme`, async ({ serve, viewer, page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const { url } = await serve(issues());
      await viewer.open(url);
      await viewer.select('Second step');
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    });
  }
});

test('opened from disk, reads the chosen folder', async ({ serve, viewer, page }) => {
  const { root } = await serve({
    ...issues(),
    'docs/issues/README.md': '# Index\n\n`**Status:** Open · **Journey:** J01 · **Effort:** 1 day`\n',
  });
  await viewer.open(pathToFileURL(path.join(root, 'tools/issues-viewer/index.html')).href);
  await page.locator('input[type="file"]').setInputFiles(path.join(root, 'docs'));
  await expect(viewer.row('Index')).toHaveText('IndexOverview');
  await viewer.select('Second step');
  await viewer.follow('002 — First step');
  await expect(viewer.heading('002 — First step')).toBeVisible();
});

test('lists this repository and shows the product epic completed', async ({ repository, viewer }) => {
  await viewer.open(repository);
  await expect(viewer.row('#001')).toContainText('Epic');
  await expect(viewer.row('#001')).toContainText('Completed');
  await viewer.select('Project foundation');
  await expect(viewer.heading('002 — Project foundation')).toBeVisible();
});
